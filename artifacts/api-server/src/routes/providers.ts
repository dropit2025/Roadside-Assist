import { Router } from "express";
import { db } from "@workspace/db";
import { providersTable, missionsTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { generateId } from "../lib/id";
import { requireAuth, requireRole } from "../lib/auth";

const router = Router();

router.get("/profile", requireAuth, requireRole("provider"), async (req, res) => {
  try {
    const user = (req as any).user;
    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.userId, user.id) });
    if (!provider) { res.status(404).json({ error: "No provider profile" }); return; }
    res.json({ ...provider, totalEarnings: Number(provider.totalEarnings), user: { ...user, passwordHash: undefined } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/profile", requireAuth, requireRole("provider"), async (req, res) => {
  try {
    const user = (req as any).user;
    const existing = await db.query.providersTable.findFirst({ where: eq(providersTable.userId, user.id) });
    if (existing) { res.status(400).json({ error: "Profile already exists" }); return; }
    const { companyName, phone, address, serviceRadius, services } = req.body;
    const id = generateId();
    await db.insert(providersTable).values({
      id, userId: user.id, companyName, phone, address,
      serviceRadius: serviceRadius ?? 30,
      services: services ?? [],
      status: "pending",
      isOnline: false,
      totalMissions: 0,
      totalEarnings: "0",
    });
    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.id, id) });
    res.status(201).json({ ...provider, totalEarnings: Number(provider!.totalEarnings) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.patch("/profile", requireAuth, requireRole("provider"), async (req, res) => {
  try {
    const user = (req as any).user;
    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.userId, user.id) });
    if (!provider) { res.status(404).json({ error: "Not found" }); return; }
    const { companyName, phone, address, serviceRadius, services } = req.body;
    const updates: any = { updatedAt: new Date() };
    if (companyName) updates.companyName = companyName;
    if (phone) updates.phone = phone;
    if (address) updates.address = address;
    if (serviceRadius) updates.serviceRadius = serviceRadius;
    if (services) updates.services = services;
    await db.update(providersTable).set(updates).where(eq(providersTable.id, provider.id));
    const updated = await db.query.providersTable.findFirst({ where: eq(providersTable.id, provider.id) });
    res.json({ ...updated, totalEarnings: Number(updated!.totalEarnings) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.patch("/availability", requireAuth, requireRole("provider"), async (req, res) => {
  try {
    const user = (req as any).user;
    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.userId, user.id) });
    if (!provider) { res.status(404).json({ error: "Not found" }); return; }
    if (provider.status !== "approved") { res.status(403).json({ error: "Account not approved" }); return; }
    await db.update(providersTable).set({ isOnline: req.body.isOnline, updatedAt: new Date() }).where(eq(providersTable.id, provider.id));
    const updated = await db.query.providersTable.findFirst({ where: eq(providersTable.id, provider.id) });
    res.json({ ...updated, totalEarnings: Number(updated!.totalEarnings) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/earnings", requireAuth, requireRole("provider"), async (req, res) => {
  try {
    const user = (req as any).user;
    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.userId, user.id) });
    if (!provider) { res.status(404).json({ error: "Not found" }); return; }
    const missions = await db.select().from(missionsTable)
      .where(eq(missionsTable.providerId, provider.id))
      .orderBy(sql`${missionsTable.createdAt} desc`);
    const completed = missions.filter(m => m.status === "completed");
    const totalEarnings = completed.reduce((sum, m) => sum + Number(m.price), 0);
    const now = new Date();
    const thisMonthEarnings = completed
      .filter(m => m.completedAt && new Date(m.completedAt).getMonth() === now.getMonth())
      .reduce((sum, m) => sum + Number(m.price), 0);

    res.json({
      totalEarnings,
      pendingPayout: 0,
      completedMissions: completed.length,
      thisMonthEarnings,
      history: completed.slice(0, 20).map(m => ({
        missionId: m.id,
        amount: Number(m.price),
        date: m.completedAt ?? m.createdAt,
        breakdownType: "towing",
        clientName: "Client",
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  try {
    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.id, req.params.id!) });
    if (!provider) { res.status(404).json({ error: "Not found" }); return; }
    res.json({ ...provider, totalEarnings: Number(provider.totalEarnings) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
