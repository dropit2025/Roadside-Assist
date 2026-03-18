import { Router } from "express";
import { db } from "@workspace/db";
import { providersTable, missionsTable, requestsTable, usersTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { generateId } from "../lib/id";
import { requireAuth, requireRole } from "../lib/auth";
import { updateProviderLocation } from "../lib/dispatch/locationCache";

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
      totalReceived: 0,
      totalAccepted: 0,
      acceptanceRate: 1.0,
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
    const { companyName, phone, address, siret, serviceRadius, alertRadius, geofenceEnabled, services } = req.body;
    const updates: any = { updatedAt: new Date() };
    if (companyName) updates.companyName = companyName;
    if (phone) updates.phone = phone;
    if (address) updates.address = address;
    if (siret !== undefined) updates.siret = siret;
    if (serviceRadius) updates.serviceRadius = Number(serviceRadius);
    if (alertRadius !== undefined) updates.alertRadius = Number(alertRadius);
    if (geofenceEnabled !== undefined) updates.geofenceEnabled = geofenceEnabled;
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

router.patch("/location", requireAuth, requireRole("provider"), async (req, res) => {
  try {
    const user = (req as any).user;
    const { lat, lng } = req.body;
    if (lat == null || lng == null) { res.status(400).json({ error: "lat and lng required" }); return; }
    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.userId, user.id) });
    if (!provider) { res.status(404).json({ error: "No provider profile" }); return; }
    updateProviderLocation(provider.id, lat, lng);
    await db.update(providersTable).set({ lat, lng, updatedAt: new Date() }).where(eq(providersTable.id, provider.id));
    res.json({ message: "Location updated" });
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
    const totalEarnings = completed.reduce((sum, m) => sum + Number(m.priceHT ?? 0), 0);
    const now = new Date();
    const thisMonthEarnings = completed
      .filter(m => m.completedAt && new Date(m.completedAt).getMonth() === now.getMonth())
      .reduce((sum, m) => sum + Number(m.priceHT ?? 0), 0);

    const historyWithDetails = await Promise.all(
      completed.slice(0, 20).map(async (m) => {
        const request = await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, m.requestId) });
        const client = await db.query.usersTable.findFirst({ where: eq(usersTable.id, m.clientId) });
        return {
          missionId: m.id,
          priceHT: Number(m.priceHT ?? 0),
          priceTTC: Number(m.priceTTC ?? 0),
          date: m.completedAt ?? m.createdAt,
          breakdownType: request?.breakdownType ?? "other",
          clientName: client?.fullName ?? "Client",
        };
      })
    );

    res.json({
      totalEarnings,
      pendingPayout: 0,
      completedMissions: completed.length,
      thisMonthEarnings,
      acceptanceRate: provider.acceptanceRate,
      totalReceived: provider.totalReceived,
      history: historyWithDetails,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/stats", requireAuth, requireRole("provider"), async (req, res) => {
  try {
    const user = (req as any).user;
    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.userId, user.id) });
    if (!provider) { res.status(404).json({ error: "Not found" }); return; }
    res.json({
      totalMissions: provider.totalMissions,
      totalReceived: provider.totalReceived,
      totalAccepted: provider.totalAccepted,
      acceptanceRate: provider.acceptanceRate,
      rating: provider.rating,
      totalEarnings: Number(provider.totalEarnings),
      badges: provider.badges,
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
    const user = await db.query.usersTable.findFirst({ where: eq(usersTable.id, provider.userId) });
    const safeUser = user ? (({ passwordHash: _pw, ...u }) => u)(user as any) : null;
    res.json({ ...provider, totalEarnings: Number(provider.totalEarnings), user: safeUser });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
