import { Router } from "express";
import { db } from "@workspace/db";
import { missionsTable, requestsTable, providersTable, usersTable } from "@workspace/db/schema";
import { eq, or, sql } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";
import { createNotification } from "../lib/notify";

const router = Router();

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
      return {
        ...m,
        price: Number(m.price),
        request: request ?? null,
        provider: provider ? { ...provider, totalEarnings: Number(provider.totalEarnings) } : null,
        client: client ? { ...client, passwordHash: undefined } : null,
      };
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
    res.json({
      ...mission,
      price: Number(mission.price),
      request: request ?? null,
      provider: provider ? { ...provider, totalEarnings: Number(provider.totalEarnings) } : null,
      client: client ? { id: client.id, email: client.email, fullName: client.fullName, phone: client.phone, role: client.role, createdAt: client.createdAt } : null,
    });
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
    const updates: any = { status, updatedAt: new Date() };
    if (status === "accepted" || status === "en_route") updates.startedAt = new Date();
    if (status === "completed") updates.completedAt = new Date();

    await db.update(missionsTable).set(updates).where(eq(missionsTable.id, mission.id));

    const notificationMessages: Record<string, { title: string; body: string }> = {
      accepted: { title: "Provider Accepted", body: "Your provider accepted the mission and will arrive soon." },
      en_route: { title: "Provider En Route", body: "Your provider is on their way to your location!" },
      on_site: { title: "Provider Arrived", body: "Your provider has arrived at your location." },
      completed: { title: "Mission Completed", body: "Your roadside assistance has been completed." },
    };

    if (notificationMessages[status]) {
      await createNotification({
        userId: mission.clientId,
        type: `mission_${status}`,
        ...notificationMessages[status],
        data: { missionId: mission.id },
      });
    }

    const updated = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, mission.id) });
    res.json({ ...updated, price: Number(updated!.price) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.patch("/:id/location", requireAuth, requireRole("provider"), async (req, res) => {
  try {
    const { lat, lng } = req.body;
    await db.update(missionsTable).set({ providerLat: lat, providerLng: lng, updatedAt: new Date() }).where(eq(missionsTable.id, req.params.id!));
    res.json({ message: "Location updated" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
