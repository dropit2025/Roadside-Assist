import { Router } from "express";
import { db } from "@workspace/db";
import { providersTable, usersTable, requestsTable, missionsTable, paymentsTable } from "@workspace/db/schema";
import { eq, count, sql } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";
import { createNotification } from "../lib/notify";

const router = Router();

router.get("/providers", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const { status } = req.query;
    let rows = await db.select().from(providersTable).orderBy(sql`${providersTable.createdAt} desc`);
    if (status) rows = rows.filter(p => p.status === status);
    const enriched = await Promise.all(rows.map(async (p) => {
      const user = await db.query.usersTable.findFirst({ where: eq(usersTable.id, p.userId) });
      return { ...p, totalEarnings: Number(p.totalEarnings), user: user ? { ...user, passwordHash: undefined } : null };
    }));
    res.json(enriched);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/providers/:id/approve", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    await db.update(providersTable).set({ status: "approved", updatedAt: new Date() }).where(eq(providersTable.id, req.params.id!));
    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.id, req.params.id!) });
    if (provider) {
      await createNotification({
        userId: provider.userId,
        type: "account_approved",
        title: "Account Approved!",
        body: "Your provider account has been approved. You can now go online and accept missions.",
      });
    }
    res.json({ ...provider, totalEarnings: Number(provider!.totalEarnings) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/providers/:id/reject", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    await db.update(providersTable).set({ status: "rejected", updatedAt: new Date() }).where(eq(providersTable.id, req.params.id!));
    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.id, req.params.id!) });
    if (provider) {
      await createNotification({
        userId: provider.userId,
        type: "account_rejected",
        title: "Account Review",
        body: req.body.reason ?? "Your provider application was not approved at this time.",
      });
    }
    res.json({ ...provider, totalEarnings: Number(provider!.totalEarnings) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/stats", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const [userCount] = await db.select({ count: count() }).from(usersTable);
    const [providerCount] = await db.select({ count: count() }).from(providersTable);
    const pendingProviders = await db.select().from(providersTable).where(eq(providersTable.status, "pending"));
    const [requestCount] = await db.select({ count: count() }).from(requestsTable);
    const activeRequests = await db.select().from(requestsTable).where(eq(requestsTable.status, "dispatching"));
    const [missionCount] = await db.select({ count: count() }).from(missionsTable);
    const completedMissions = await db.select().from(missionsTable).where(eq(missionsTable.status, "completed"));
    const payments = await db.select().from(paymentsTable).where(eq(paymentsTable.status, "paid"));
    const totalRevenue = payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const now = new Date();
    const thisMonthRevenue = payments
      .filter(p => new Date(p.createdAt).getMonth() === now.getMonth())
      .reduce((sum, p) => sum + Number(p.amount), 0);

    res.json({
      totalUsers: Number(userCount?.count ?? 0),
      totalProviders: Number(providerCount?.count ?? 0),
      pendingProviders: pendingProviders.length,
      totalRequests: Number(requestCount?.count ?? 0),
      activeRequests: activeRequests.length,
      totalMissions: Number(missionCount?.count ?? 0),
      completedMissions: completedMissions.length,
      totalRevenue,
      revenueThisMonth: thisMonthRevenue,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/missions", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const missions = await db.select().from(missionsTable).orderBy(sql`${missionsTable.createdAt} desc`);
    res.json(missions.map(m => ({ ...m, priceHT: Number(m.priceHT ?? 0), priceTTC: Number(m.priceTTC ?? 0) })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/payments", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const payments = await db.select().from(paymentsTable).orderBy(sql`${paymentsTable.createdAt} desc`);
    res.json(payments.map(p => ({ ...p, amount: Number(p.amount) })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
