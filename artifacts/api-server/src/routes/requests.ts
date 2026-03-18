import { Router } from "express";
import { db } from "@workspace/db";
import { requestsTable, providersTable, usersTable, missionsTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { generateId } from "../lib/id";
import { requireAuth, requireRole } from "../lib/auth";
import { enqueueDispatch } from "../lib/queue";
import { logger } from "../lib/logger";

const router = Router();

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

router.post("/", requireAuth, requireRole("client"), async (req, res) => {
  try {
    const user = (req as any).user;
    const { breakdownType, description, lat, lng, address, insuranceInfo } = req.body;
    if (!breakdownType || lat == null || lng == null) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }

    const id = generateId();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await db.insert(requestsTable).values({
      id,
      clientId: user.id,
      breakdownType,
      description: description ?? null,
      lat,
      lng,
      address: address ?? null,
      insuranceInfo: insuranceInfo ?? null,
      status: "submitted",
      expiresAt,
    });

    const row = await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, id) });

    res.status(201).json(row);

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

router.patch("/:id", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const row = await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, req.params.id!) });
    if (!row) { res.status(404).json({ error: "Not found" }); return; }
    if (user.role !== "admin" && row.clientId !== user.id) {
      res.status(403).json({ error: "Forbidden" }); return;
    }
    const { status } = req.body;
    await db.update(requestsTable).set({ status, updatedAt: new Date() }).where(eq(requestsTable.id, row.id));
    const updated = await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, row.id) });
    res.json(updated);
  } catch (err) {
    console.error(err);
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
