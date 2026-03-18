import { Router } from "express";
import { db } from "@workspace/db";
import { missionsTable, requestsTable, providersTable, usersTable, paymentsTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";
import { createNotification } from "../lib/notify";
import { updateProviderLocation } from "../lib/dispatch/locationCache";
import { broadcastToMission, sendToUser } from "../lib/websocket";
import { sendPushToUser } from "../lib/push";
import { logSecurityEvent, logDispatch, logger, logPayment, logAlert } from "../lib/logger";
import { haversineKm } from "../lib/dispatch/matcher";
import { enqueueDispatch } from "../lib/queue";
import { redisSetNX } from "../lib/redis";

const router = Router();

// ─────────────────────────────────────────────────────────
// State machine — seules ces transitions sont autorisées
// ─────────────────────────────────────────────────────────
const MISSION_TRANSITIONS: Record<string, string[]> = {
  awaiting_provider_acceptance: ["accepted", "cancelled"],
  accepted: ["en_route", "cancelled"],
  en_route: ["on_site", "cancelled"],
  on_site: ["in_progress", "cancelled"],
  in_progress: ["completed"],
  completed: [],
  cancelled: [],
};

function isValidTransition(from: string, to: string): boolean {
  return (MISSION_TRANSITIONS[from] ?? []).includes(to);
}

function enrichMission(m: any, request: any, provider: any, client: any, providerUser?: any) {
  return {
    ...m,
    priceHT: Number(m.priceHT ?? m.price_ht ?? 0),
    priceTTC: Number(m.priceTTC ?? m.price_ttc ?? 0),
    price: Number(m.priceTTC ?? m.price_ttc ?? 0),
    request: request ?? null,
    provider: provider ? {
      ...provider,
      fullName: providerUser?.fullName ?? provider.fullName ?? null,
      email: providerUser?.email ?? provider.email ?? null,
      totalEarnings: Number(provider.totalEarnings),
      badges: provider.badges ?? [],
    } : null,
    client: client ? { id: client.id, email: client.email, fullName: client.fullName, phone: client.phone, role: client.role } : null,
  };
}

async function fetchProviderUser(provider: any): Promise<any> {
  if (!provider?.userId) return null;
  return db.query.usersTable.findFirst({ where: eq(usersTable.id, provider.userId) });
}

// ─────────────────────────────────────────────────────────
// GET / — liste des missions selon rôle
// ─────────────────────────────────────────────────────────
router.get("/", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    let rows: any[];

    if (user.role === "admin") {
      rows = await db.select().from(missionsTable).orderBy(sql`${missionsTable.createdAt} desc`);
    } else if (user.role === "provider") {
      const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.userId, user.id) });
      if (!provider) { res.json([]); return; }
      rows = await db.select().from(missionsTable).where(eq(missionsTable.providerId, provider.id)).orderBy(sql`${missionsTable.createdAt} desc`);
    } else {
      rows = await db.select().from(missionsTable).where(eq(missionsTable.clientId, user.id)).orderBy(sql`${missionsTable.createdAt} desc`);
    }

    const enriched = await Promise.all(rows.map(async (m) => {
      const request = await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, m.requestId) });
      const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.id, m.providerId) });
      const client = await db.query.usersTable.findFirst({ where: eq(usersTable.id, m.clientId) });
      const providerUser = await fetchProviderUser(provider);
      return enrichMission(m, request, provider, client, providerUser);
    }));

    res.json(enriched);
  } catch (err) {
    logger.error("[MISSION] list error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

// ─────────────────────────────────────────────────────────
// GET /:id
// ─────────────────────────────────────────────────────────
router.get("/:id", requireAuth, async (req, res) => {
  try {
    const mission = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, req.params.id!) });
    if (!mission) { res.status(404).json({ error: "Not found" }); return; }

    const user = (req as any).user;
    if (user.role === "client" && mission.clientId !== user.id) {
      res.status(403).json({ error: "Forbidden" }); return;
    }
    if (user.role === "provider") {
      const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.userId, user.id) });
      if (!provider || mission.providerId !== provider.id) {
        res.status(403).json({ error: "Forbidden" }); return;
      }
    }

    const request = await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, mission.requestId) });
    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.id, mission.providerId) });
    const client = await db.query.usersTable.findFirst({ where: eq(usersTable.id, mission.clientId) });
    const providerUser = await fetchProviderUser(provider);
    res.json(enrichMission(mission, request, provider, client, providerUser));
  } catch (err) {
    logger.error("[MISSION] get error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

// ─────────────────────────────────────────────────────────
// PATCH /:id/status — machine d'états stricte
// ─────────────────────────────────────────────────────────
router.patch("/:id/status", requireAuth, requireRole("provider"), async (req, res) => {
  try {
    const user = (req as any).user;
    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.userId, user.id) });
    if (!provider) { res.status(403).json({ error: "No provider profile" }); return; }

    const mission = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, req.params.id!) });
    if (!mission || mission.providerId !== provider.id) {
      res.status(403).json({ error: "Forbidden" }); return;
    }

    if (["completed", "cancelled"].includes(mission.status)) {
      res.status(400).json({ error: `Mission already ${mission.status} — no further transitions allowed` });
      return;
    }

    const { status } = req.body;
    if (!status || typeof status !== "string") {
      res.status(400).json({ error: "status is required" }); return;
    }

    if (!isValidTransition(mission.status, status)) {
      res.status(400).json({
        error: `Invalid transition: ${mission.status} → ${status}`,
        allowedTransitions: MISSION_TRANSITIONS[mission.status] ?? [],
      });
      return;
    }

    const updates: any = { status, updatedAt: new Date() };
    if (status === "accepted") updates.startedAt = new Date();
    if (status === "completed") updates.completedAt = new Date();

    // ── Complétion : capture automatique du paiement ──────
    if (status === "completed") {
      await db.update(providersTable).set({
        totalMissions: sql`total_missions + 1`,
        totalEarnings: sql`total_earnings + ${mission.priceHT ?? 0}`,
        updatedAt: new Date(),
      }).where(eq(providersTable.id, provider.id));

      // Capture automatique en arrière-plan
      triggerAutoCapture(mission.id, mission.clientId).catch((err) => {
        logger.error("[MISSION] auto-capture failed", { missionId: mission.id, error: (err as Error).message });
      });
    }

    // ── Annulation prestataire : pénalité + re-dispatch ───
    if (status === "cancelled") {
      logSecurityEvent("PROVIDER_CANCELLED_MISSION", {
        providerId: provider.id,
        missionId: mission.id,
        previousStatus: mission.status,
        userId: user.id,
      });
      if (["en_route", "on_site", "in_progress"].includes(mission.status)) {
        logAlert("Annulation prestataire depuis état critique — re-dispatch requis", {
          missionId: mission.id,
          providerId: provider.id,
          clientId: mission.clientId,
          previousStatus: mission.status,
          action: "auto_redispatch_triggered",
        });
      }

      await db.update(providersTable).set({
        totalReceived: sql`total_received + 1`,
        acceptanceRate: sql`CASE WHEN total_received + 1 = 0 THEN 0 ELSE CAST(total_accepted AS real) / CAST(total_received + 1 AS real) END`,
        updatedAt: new Date(),
      }).where(eq(providersTable.id, provider.id));

      // Notifier le client + déclencher un re-dispatch
      await createNotification({
        userId: mission.clientId,
        type: "mission_cancelled",
        title: "Mission annulée par le prestataire",
        body: "Votre dépanneur a annulé. Nous cherchons un remplaçant automatiquement.",
        data: { missionId: mission.id },
      });
      sendPushToUser(mission.clientId, {
        title: "Mission annulée",
        body: "Votre dépanneur a annulé. Recherche d'un remplaçant...",
        data: { type: "mission_cancelled", missionId: mission.id },
      }).catch(() => {});

      // Re-dispatch sur la request liée (en tâche de fond)
      triggerRedispatch(mission.requestId, provider.id).catch((err) => {
        logger.error("[MISSION] redispatch failed", { requestId: mission.requestId, error: (err as Error).message });
      });
    }

    await db.update(missionsTable).set(updates).where(eq(missionsTable.id, mission.id));

    const notifMap: Record<string, { title: string; body: string }> = {
      accepted: { title: "Mission acceptée ✓", body: "Votre dépanneur a accepté et arrive bientôt." },
      en_route: { title: "Dépanneur en route", body: "Votre dépanneur est en route vers votre position !" },
      on_site: { title: "Dépanneur arrivé", body: "Votre dépanneur est arrivé sur place." },
      in_progress: { title: "Intervention en cours", body: "L'intervention a démarré." },
      completed: { title: "Mission terminée ✓", body: "Votre assistance a été réalisée. Merci pour votre confiance !" },
    };

    if (notifMap[status]) {
      await createNotification({ userId: mission.clientId, type: `mission_${status}`, ...notifMap[status]!, data: { missionId: mission.id } });
      sendPushToUser(mission.clientId, { ...notifMap[status]!, data: { type: `mission_${status}`, missionId: mission.id } }).catch(() => {});
    }

    broadcastToMission(mission.id, { type: "mission_status_update", missionId: mission.id, status, previousStatus: mission.status });

    logDispatch(`Mission status updated: ${mission.status} → ${status}`, { missionId: mission.id, providerId: provider.id });

    const updated = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, mission.id) });
    const request = await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, updated!.requestId) });
    const p = await db.query.providersTable.findFirst({ where: eq(providersTable.id, updated!.providerId) });
    const client = await db.query.usersTable.findFirst({ where: eq(usersTable.id, updated!.clientId) });
    const providerUser = await fetchProviderUser(p);
    res.json(enrichMission(updated, request, p, client, providerUser));
  } catch (err) {
    logger.error("[MISSION] status update error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

// ─────────────────────────────────────────────────────────
// PATCH /:id/location — MAJ position GPS temps réel
// ─────────────────────────────────────────────────────────
router.patch("/:id/location", requireAuth, requireRole("provider"), async (req, res) => {
  try {
    const user = (req as any).user;
    const { lat, lng } = req.body;

    if (lat == null || lng == null || typeof lat !== "number" || typeof lng !== "number") {
      res.status(400).json({ error: "lat and lng are required and must be numbers" });
      return;
    }

    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.userId, user.id) });
    if (provider) updateProviderLocation(provider.id, lat, lng);

    const mission = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, req.params.id!) });
    if (!mission || (provider && mission.providerId !== provider.id)) {
      res.status(403).json({ error: "Forbidden" }); return;
    }

    await db.update(missionsTable)
      .set({ providerLat: lat, providerLng: lng, updatedAt: new Date() })
      .where(eq(missionsTable.id, req.params.id!));

    const request = await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, mission.requestId) });
    let etaMinutes: number | undefined;
    let distanceKm: number | undefined;

    if (request) {
      const dist = haversineKm(lat, lng, request.lat, request.lng);
      distanceKm = Math.round(dist * 10) / 10;
      etaMinutes = Math.max(1, Math.round((dist / 40) * 60));
    }

    const locationPayload = { type: "provider_location_update", missionId: mission.id, lat, lng, distanceKm, etaMinutes };
    broadcastToMission(mission.id, locationPayload);
    sendToUser(mission.clientId, { type: "provider_eta_update", ...locationPayload });

    res.json({ message: "Location updated", distanceKm, etaMinutes });
  } catch (err) {
    logger.error("[MISSION] location update error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

// ─────────────────────────────────────────────────────────
// Helpers internes
// ─────────────────────────────────────────────────────────

async function triggerAutoCapture(missionId: string, clientId: string): Promise<void> {
  const payment = await db.query.paymentsTable.findFirst({ where: eq(paymentsTable.missionId, missionId) });
  if (!payment) {
    logPayment("Auto-capture skipped: no payment record", { missionId });
    return;
  }
  if (payment.status === "paid") {
    logPayment("Auto-capture skipped: already paid", { missionId });
    return;
  }

  const key = process.env["STRIPE_SECRET_KEY"];
  if (!key) {
    await db.update(paymentsTable).set({ status: "paid", updatedAt: new Date() }).where(eq(paymentsTable.missionId, missionId));
    await db.update(missionsTable).set({ paymentStatus: "paid", updatedAt: new Date() }).where(eq(missionsTable.id, missionId));
    logPayment("Auto-capture (mock) on mission completion", { missionId });
    await createNotification({ userId: clientId, type: "payment_success", title: "Paiement confirmé ✓", body: "Votre paiement a été traité avec succès.", data: { missionId } });
    return;
  }

  if (!payment.stripePaymentIntentId) {
    logPayment("Auto-capture skipped: no paymentIntentId", { missionId });
    return;
  }

  const alreadyCaptured = !(await redisSetNX(`capture:${missionId}`, "1", 3600));
  if (alreadyCaptured) {
    logPayment("Auto-capture duplicate blocked", { missionId });
    return;
  }

  const Stripe = require("stripe");
  const stripe = new Stripe(key, { apiVersion: "2024-06-20" });
  const captured = await stripe.paymentIntents.capture(payment.stripePaymentIntentId);

  await db.update(paymentsTable).set({ status: "paid", updatedAt: new Date() }).where(eq(paymentsTable.missionId, missionId));
  await db.update(missionsTable).set({ paymentStatus: "paid", updatedAt: new Date() }).where(eq(missionsTable.id, missionId));

  logPayment("Auto-capture on mission completion", { missionId, amount: captured.amount_received / 100 });
  await createNotification({ userId: clientId, type: "payment_success", title: "Paiement capturé ✓", body: `Paiement de ${(captured.amount_received / 100).toFixed(2)} € confirmé.`, data: { missionId } });
}

async function triggerRedispatch(requestId: string, excludedProviderId: string): Promise<void> {
  const request = await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, requestId) });
  if (!request || ["completed", "cancelled", "no_providers_found"].includes(request.status)) {
    logDispatch("Redispatch skipped: request not in redispatchable state", { requestId, status: request?.status });
    return;
  }

  await db.update(requestsTable).set({
    status: "submitted",
    dispatchAttempts: 0,
    dispatchedProviderId: null,
    updatedAt: new Date(),
  }).where(eq(requestsTable.id, requestId));

  logDispatch("Redispatch triggered after provider cancellation", { requestId, excludedProviderId });
  enqueueDispatch(requestId).catch((err: Error) => {
    logger.error("[REDISPATCH] enqueue failed", { requestId, error: err.message });
  });
}

export default router;
