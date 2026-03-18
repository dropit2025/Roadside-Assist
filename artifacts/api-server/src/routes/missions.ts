import { Router } from "express";
import { db } from "@workspace/db";
import { missionsTable, requestsTable, providersTable, usersTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";
import { createNotification } from "../lib/notify";
import { updateProviderLocation } from "../lib/dispatch/locationCache";
import { broadcastToMission, sendToUser } from "../lib/websocket";
import { sendPushToUser } from "../lib/push";
import { logSecurityEvent, logDispatch, logger } from "../lib/logger";
import { haversineKm } from "../lib/dispatch/matcher";

const router = Router();

function enrichMission(m: any, request: any, provider: any, client: any) {
  return {
    ...m,
    priceHT: Number(m.priceHT ?? m.price_ht ?? 0),
    priceTTC: Number(m.priceTTC ?? m.price_ttc ?? 0),
    price: Number(m.priceTTC ?? m.price_ttc ?? 0),
    request: request ?? null,
    provider: provider ? {
      ...provider,
      totalEarnings: Number(provider.totalEarnings),
      badges: provider.badges ?? [],
    } : null,
    client: client ? { id: client.id, email: client.email, fullName: client.fullName, phone: client.phone, role: client.role } : null,
  };
}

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
      return enrichMission(m, request, provider, client);
    }));

    res.json(enriched);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  try {
    const mission = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, req.params.id!) });
    if (!mission) { res.status(404).json({ error: "Not found" }); return; }
    const request = await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, mission.requestId) });
    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.id, mission.providerId) });
    const client = await db.query.usersTable.findFirst({ where: eq(usersTable.id, mission.clientId) });
    res.json(enrichMission(mission, request, provider, client));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.patch("/:id/status", requireAuth, requireRole("provider"), async (req, res) => {
  try {
    const user = (req as any).user;
    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.userId, user.id) });
    if (!provider) { res.status(403).json({ error: "No provider profile" }); return; }

    const mission = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, req.params.id!) });
    if (!mission || mission.providerId !== provider.id) {
      res.status(403).json({ error: "Forbidden" }); return;
    }

    const { status } = req.body;
    const VALID_PROVIDER_STATUSES = ["accepted", "en_route", "on_site", "in_progress", "completed", "cancelled"];
    if (!VALID_PROVIDER_STATUSES.includes(status)) {
      res.status(400).json({ error: `Statut invalide: ${status}` });
      return;
    }

    if (status === "cancelled" && !["accepted", "en_route"].includes(mission.status)) {
      res.status(400).json({ error: `Impossible d'annuler depuis l'état: ${mission.status}` });
      return;
    }

    const updates: any = { status, updatedAt: new Date() };
    if (status === "accepted" || status === "en_route") updates.startedAt = new Date();

    if (status === "completed") {
      updates.completedAt = new Date();
      await db.update(providersTable).set({
        totalMissions: sql`total_missions + 1`,
        totalEarnings: sql`total_earnings + ${mission.priceHT ?? 0}`,
        updatedAt: new Date(),
      }).where(eq(providersTable.id, provider.id));
    }

    if (status === "cancelled") {
      logSecurityEvent("PROVIDER_CANCELLED_MISSION", {
        providerId: provider.id,
        missionId: mission.id,
        previousStatus: mission.status,
        userId: user.id,
      });
      await db.update(providersTable).set({
        totalReceived: sql`total_received + 1`,
        acceptanceRate: sql`CAST(total_accepted AS real) / CAST(total_received + 1 AS real)`,
        updatedAt: new Date(),
      }).where(eq(providersTable.id, provider.id));
    }

    await db.update(missionsTable).set(updates).where(eq(missionsTable.id, mission.id));

    const msgs: Record<string, { title: string; body: string }> = {
      accepted: { title: "Mission acceptée", body: "Votre dépanneur a accepté la mission et arrive bientôt." },
      en_route: { title: "🚗 Dépanneur en route", body: "Votre dépanneur est en route vers votre position !" },
      on_site: { title: "📍 Dépanneur arrivé", body: "Votre dépanneur est arrivé à votre position." },
      in_progress: { title: "🔧 Intervention en cours", body: "L'intervention a démarré." },
      completed: { title: "✅ Mission terminée", body: "Votre assistance routière a été réalisée." },
      cancelled: { title: "❌ Mission annulée par le prestataire", body: "Votre dépanneur a annulé. Nous recherchons un remplaçant." },
    };

    if (msgs[status]) {
      await createNotification({ userId: mission.clientId, type: `mission_${status}`, ...msgs[status], data: { missionId: mission.id } });
      sendPushToUser(mission.clientId, { ...msgs[status], data: { type: `mission_${status}`, missionId: mission.id } }).catch(() => {});
    }

    broadcastToMission(mission.id, { type: "mission_status_update", missionId: mission.id, status });

    const updated = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, mission.id) });
    const request = await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, updated!.requestId) });
    const p = await db.query.providersTable.findFirst({ where: eq(providersTable.id, updated!.providerId) });
    const client = await db.query.usersTable.findFirst({ where: eq(usersTable.id, updated!.clientId) });
    res.json(enrichMission(updated, request, p, client));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.patch("/:id/location", requireAuth, requireRole("provider"), async (req, res) => {
  try {
    const user = (req as any).user;
    const { lat, lng } = req.body;

    if (lat == null || lng == null) {
      res.status(400).json({ error: "lat and lng are required" });
      return;
    }

    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.userId, user.id) });
    if (provider) {
      updateProviderLocation(provider.id, lat, lng);
    }

    await db.update(missionsTable).set({ providerLat: lat, providerLng: lng, updatedAt: new Date() }).where(eq(missionsTable.id, req.params.id!));

    const mission = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, req.params.id!) });
    if (mission) {
      const request = await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, mission.requestId) });
      let etaMinutes: number | undefined;
      let distanceKm: number | undefined;

      if (request) {
        const dist = haversineKm(lat, lng, request.lat, request.lng);
        distanceKm = Math.round(dist * 10) / 10;
        etaMinutes = Math.max(1, Math.round((dist / 40) * 60));
      }

      const locationPayload = {
        type: "provider_location_update",
        missionId: mission.id,
        lat,
        lng,
        distanceKm,
        etaMinutes,
      };

      broadcastToMission(mission.id, locationPayload);
      sendToUser(mission.clientId, { type: "provider_eta_update", ...locationPayload });
    }

    res.json({ message: "Location updated" });
  } catch (err) {
    logger.error("[MISSION] location update error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
