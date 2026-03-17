import { Router } from "express";
import { db } from "@workspace/db";
import { requestsTable, offersTable, providersTable, usersTable } from "@workspace/db/schema";
import { eq, and, count, sql } from "drizzle-orm";
import { generateId } from "../lib/id";
import { requireAuth, requireRole } from "../lib/auth";
import { createNotification } from "../lib/notify";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    let rows: any[];

    if (user.role === "admin") {
      rows = await db.select().from(requestsTable).orderBy(sql`${requestsTable.createdAt} desc`);
    } else if (user.role === "provider") {
      rows = await db.select().from(requestsTable)
        .where(eq(requestsTable.status, "offers_open"))
        .orderBy(sql`${requestsTable.createdAt} desc`);
    } else {
      rows = await db.select().from(requestsTable)
        .where(eq(requestsTable.clientId, user.id))
        .orderBy(sql`${requestsTable.createdAt} desc`);
    }

    const result = await Promise.all(rows.map(async (r) => {
      const [offerCount] = await db.select({ count: count() }).from(offersTable).where(eq(offersTable.requestId, r.id));
      return { ...r, offersCount: Number(offerCount?.count ?? 0) };
    }));

    res.json(result);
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
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await db.insert(requestsTable).values({
      id,
      clientId: user.id,
      breakdownType,
      description: description ?? null,
      lat,
      lng,
      address: address ?? null,
      insuranceInfo: insuranceInfo ?? null,
      status: "offers_open",
      expiresAt,
    });
    const row = await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, id) });
    res.status(201).json({ ...row, offersCount: 0 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  try {
    const row = await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, req.params.id!) });
    if (!row) { res.status(404).json({ error: "Not found" }); return; }
    const [offerCount] = await db.select({ count: count() }).from(offersTable).where(eq(offersTable.requestId, row.id));
    const offers = await db.select().from(offersTable).where(eq(offersTable.requestId, row.id));
    res.json({ ...row, offersCount: Number(offerCount?.count ?? 0), offers });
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
    const [offerCount] = await db.select({ count: count() }).from(offersTable).where(eq(offersTable.requestId, row.id));
    res.json({ ...updated, offersCount: Number(offerCount?.count ?? 0) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
