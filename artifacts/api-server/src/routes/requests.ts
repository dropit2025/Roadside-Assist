import { Router } from "express";
import { db } from "@workspace/db";
import { requestsTable, providersTable, usersTable, missionsTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { generateId } from "../lib/id";
import { requireAuth, requireRole } from "../lib/auth";
import { enqueueDispatch } from "../lib/queue";
import { z } from "zod/v4";
import { handleDispatchResponse } from "../lib/dispatch/dispatcher";
import { logger, logSecurityEvent } from "../lib/logger";
import { requestRateLimiter } from "../middleware/rateLimiter";

const router = Router();

const BREAKDOWN_TYPES = ["towing", "flat_tire", "battery", "fuel", "lockout", "other"] as const;

const createRequestSchema = z.object({
  breakdownType: z.enum(BREAKDOWN_TYPES),
  description: z.string().max(1000).optional(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  address: z.string().max(500).optional(),
  insuranceInfo: z.string().max(500).optional(),
  isAutoroute: z.boolean().optional().default(false),
  autorouteMarker: z.string().max(50).optional(),
});

router.get("/", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    let rows: any[];

    if (user.role === "admin") {
      rows = await db.select().from(requestsTable).orderBy(sql`${requestsTable.createdAt} desc`);
    } else if (user.role === "provider") {
      rows = await db.select().from(requestsTable)
        .where(eq(requestsTable.status, "dispatching"))
        .orderBy(sql`${requestsTable.createdAt} desc`);
    } else {
      rows = await db.select().from(requestsTable)
        .where(eq(requestsTable.clientId, user.id))
        .orderBy(sql`${requestsTable.createdAt} desc`);
    }

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/", requireAuth, requireRole("client"), requestRateLimiter, async (req, res) => {
  try {
    const user = (req as any).user;
    const parsed = createRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Validation error", details: parsed.error.issues });
      return;
    }
    const { breakdownType, description, lat, lng, address, insuranceInfo, isAutoroute, autorouteMarker } = parsed.data;

    const id = generateId();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    const autoInsuranceInfo = isAutoroute
      ? `[AUTOROUTE] ${autorouteMarker ? `PR ${autorouteMarker} — ` : ""}${insuranceInfo || "Remboursement assurance — Prestataire agréé autoroute"}`
      : (insuranceInfo ?? null);

    await db.insert(requestsTable).values({
      id,
      clientId: user.id,
      breakdownType,
      description: description ?? null,
      lat,
      lng,
      address: address ?? null,
      insuranceInfo: autoInsuranceInfo,
      isAutoroute: isAutoroute ?? false,
      autorouteMarker: autorouteMarker ?? null,
      status: "submitted",
      expiresAt,
    });

    const row = await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, id) });

    res.status(201).json(row);

    if (isAutoroute) {
      logger.info("[REQUEST] Autoroute request — dispatching certified provider, insurance flow", { requestId: id, autorouteMarker });
    }

    enqueueDispatch(id).catch((err: Error) =>
      logger.error("[REQUEST] Failed to enqueue dispatch", { requestId: id, error: err.message }),
    );
  } catch (err) {
    logger.error("[REQUEST] Create error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  try {
    const row = await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, req.params.id!) });
    if (!row) { res.status(404).json({ error: "Not found" }); return; }

    const mission = await db.query.missionsTable.findFirst({ where: eq(missionsTable.requestId, row.id) });
    res.json({ ...row, missionId: mission?.id ?? null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

const ALLOWED_REQUEST_STATUSES = ["submitted", "dispatching", "offer_selected", "expired", "cancelled", "no_providers_found"] as const;
const CLIENT_ALLOWED_STATUS_TRANSITIONS: Record<string, string[]> = {
  submitted: ["cancelled"],
  dispatching: ["cancelled"],
};

router.patch("/:id", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const row = await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, req.params.id!) });
    if (!row) { res.status(404).json({ error: "Not found" }); return; }
    if (user.role !== "admin" && row.clientId !== user.id) {
      res.status(403).json({ error: "Forbidden" }); return;
    }
    const { status } = req.body;
    if (!status || !ALLOWED_REQUEST_STATUSES.includes(status)) {
      res.status(400).json({ error: "Invalid status" }); return;
    }
    if (user.role !== "admin") {
      const allowed = CLIENT_ALLOWED_STATUS_TRANSITIONS[row.status] ?? [];
      if (!allowed.includes(status)) {
        res.status(403).json({ error: "Status transition not allowed" }); return;
      }
    }
    await db.update(requestsTable).set({ status, updatedAt: new Date() }).where(eq(requestsTable.id, row.id));
    const updated = await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, row.id) });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/:id/dispatch-accept", requireAuth, requireRole("provider"), async (req, res) => {
  try {
    const user = (req as any).user;
    const requestId = req.params.id!;

    const row = await db.query.requestsTable.findFirst({
      where: eq(requestsTable.id, requestId),
    });
    if (!row) {
      res.status(404).json({ error: "Request not found" });
      return;
    }

    const provider = await db.query.providersTable.findFirst({
      where: eq(providersTable.userId, user.id),
    });
    if (!provider) {
      res.status(403).json({ error: "Provider profile not found" });
      return;
    }

    if (row.status !== "dispatching" || row.dispatchedProviderId !== provider.id) {
      res.status(400).json({
        error: "This request is not currently dispatched to you",
        status: row.status,
        dispatchedTo: row.dispatchedProviderId,
      });
      return;
    }

    handleDispatchResponse(requestId, true);
    res.json({ accepted: true, requestId });
  } catch (err) {
    logger.error("[REQUEST] dispatch-accept error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/:id/dispatch-reject", requireAuth, requireRole("provider"), async (req, res) => {
  try {
    const user = (req as any).user;
    const requestId = req.params.id!;

    const row = await db.query.requestsTable.findFirst({
      where: eq(requestsTable.id, requestId),
    });
    if (!row) {
      res.status(404).json({ error: "Request not found" });
      return;
    }

    const provider = await db.query.providersTable.findFirst({
      where: eq(providersTable.userId, user.id),
    });
    if (!provider || row.dispatchedProviderId !== provider.id) {
      res.status(403).json({ error: "Not your dispatch" });
      return;
    }

    handleDispatchResponse(requestId, false);
    res.json({ rejected: true, requestId });
  } catch (err) {
    logger.error("[REQUEST] dispatch-reject error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/:id/retry", requireAuth, requireRole("client"), async (req, res) => {
  try {
    const user = (req as any).user;
    const row = await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, req.params.id!) });
    if (!row || row.clientId !== user.id) { res.status(403).json({ error: "Forbidden" }); return; }
    if (!["no_providers_found", "expired"].includes(row.status)) {
      res.status(400).json({ error: "Request cannot be retried in current status" }); return;
    }

    await db.update(requestsTable).set({ status: "submitted", dispatchAttempts: 0, updatedAt: new Date() }).where(eq(requestsTable.id, row.id));
    res.json({ message: "Retrying dispatch" });
    enqueueDispatch(row.id).catch((err: Error) =>
      logger.error("[REQUEST] Failed to enqueue retry dispatch", { requestId: row.id, error: err.message }),
    );
  } catch (err) {
    logger.error("[REQUEST] Retry error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
