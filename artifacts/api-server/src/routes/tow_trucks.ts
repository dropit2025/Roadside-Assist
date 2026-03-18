import { Router } from "express";
import { db } from "@workspace/db";
import { towTrucksTable, driversTable, providersTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { generateId } from "../lib/id";
import { requireAuth, requireRole } from "../lib/auth";
import { updateTruckLocation } from "../lib/dispatch/locationCache";

const router = Router();

function getProvider(userId: string) {
  return db.query.providersTable.findFirst({ where: eq(providersTable.userId, userId) });
}

router.get("/", requireAuth, requireRole("provider", "driver", "admin"), async (req, res) => {
  try {
    const user = (req as any).user;
    let providerId: string | undefined;
    if (user.role === "provider") {
      const p = await getProvider(user.id);
      if (!p) { res.status(404).json({ error: "No provider profile" }); return; }
      providerId = p.id;
    } else if (user.role === "driver") {
      const d = await db.query.driversTable.findFirst({ where: eq(driversTable.userId, user.id) });
      if (!d) { res.status(404).json({ error: "No driver profile" }); return; }
      providerId = d.providerId;
    } else if (user.role === "admin") {
      const pid = req.query.providerId as string;
      if (pid) providerId = pid;
    }
    const trucks = providerId
      ? await db.select().from(towTrucksTable).where(eq(towTrucksTable.providerId, providerId))
      : await db.select().from(towTrucksTable);
    res.json(trucks);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/", requireAuth, requireRole("provider"), async (req, res) => {
  try {
    const user = (req as any).user;
    const provider = await getProvider(user.id);
    if (!provider) { res.status(404).json({ error: "No provider profile" }); return; }
    const {
      name, type, brand, model, licensePlate, year, color,
      maxTonnage, maxVehicleLength, maxVehicleWidth, maxVehicleWeight,
      plateformLength, plateformWidth, hasWinch, hasFourWheelDrive,
      hasLowLoader, services, notes,
    } = req.body;
    if (!name || !type || !brand || !model || !licensePlate || maxTonnage == null) {
      res.status(400).json({ error: "Missing required fields: name, type, brand, model, licensePlate, maxTonnage" });
      return;
    }
    const id = generateId();
    await db.insert(towTrucksTable).values({
      id, providerId: provider.id, name, type, brand, model,
      licensePlate: licensePlate.toUpperCase(),
      year: year ?? null, color: color ?? null,
      maxTonnage: Number(maxTonnage),
      maxVehicleLength: maxVehicleLength ? Number(maxVehicleLength) : null,
      maxVehicleWidth: maxVehicleWidth ? Number(maxVehicleWidth) : null,
      maxVehicleWeight: maxVehicleWeight ? Number(maxVehicleWeight) : null,
      plateformLength: plateformLength ? Number(plateformLength) : null,
      plateformWidth: plateformWidth ? Number(plateformWidth) : null,
      hasWinch: hasWinch ?? false,
      hasFourWheelDrive: hasFourWheelDrive ?? false,
      hasLowLoader: hasLowLoader ?? false,
      services: services ?? [],
      notes: notes ?? null,
    });
    const truck = await db.query.towTrucksTable.findFirst({ where: eq(towTrucksTable.id, id) });
    res.status(201).json(truck);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.patch("/:id", requireAuth, requireRole("provider"), async (req, res) => {
  try {
    const user = (req as any).user;
    const provider = await getProvider(user.id);
    if (!provider) { res.status(404).json({ error: "No provider profile" }); return; }
    const truck = await db.query.towTrucksTable.findFirst({
      where: and(eq(towTrucksTable.id, req.params.id!), eq(towTrucksTable.providerId, provider.id)),
    });
    if (!truck) { res.status(404).json({ error: "Truck not found" }); return; }
    const allowed = ["name","type","brand","model","licensePlate","year","color","maxTonnage","maxVehicleLength","maxVehicleWidth","maxVehicleWeight","plateformLength","plateformWidth","hasWinch","hasFourWheelDrive","hasLowLoader","services","notes","isAvailable"];
    const updates: any = { updatedAt: new Date() };
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    if (updates.licensePlate) updates.licensePlate = updates.licensePlate.toUpperCase();
    await db.update(towTrucksTable).set(updates).where(eq(towTrucksTable.id, truck.id));
    const updated = await db.query.towTrucksTable.findFirst({ where: eq(towTrucksTable.id, truck.id) });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.delete("/:id", requireAuth, requireRole("provider"), async (req, res) => {
  try {
    const user = (req as any).user;
    const provider = await getProvider(user.id);
    if (!provider) { res.status(404).json({ error: "No provider profile" }); return; }
    const truck = await db.query.towTrucksTable.findFirst({
      where: and(eq(towTrucksTable.id, req.params.id!), eq(towTrucksTable.providerId, provider.id)),
    });
    if (!truck) { res.status(404).json({ error: "Truck not found" }); return; }
    await db.delete(towTrucksTable).where(eq(towTrucksTable.id, truck.id));
    res.json({ message: "Deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.patch("/:id/patrol", requireAuth, requireRole("provider", "driver"), async (req, res) => {
  try {
    const user = (req as any).user;
    const { isPatrolling, lat, lng } = req.body;
    let truck = await db.query.towTrucksTable.findFirst({ where: eq(towTrucksTable.id, req.params.id!) });
    if (!truck) { res.status(404).json({ error: "Truck not found" }); return; }
    if (user.role === "provider") {
      const p = await getProvider(user.id);
      if (!p || truck.providerId !== p.id) { res.status(403).json({ error: "Forbidden" }); return; }
    } else if (user.role === "driver") {
      const d = await db.query.driversTable.findFirst({ where: eq(driversTable.userId, user.id) });
      if (!d || d.truckId !== truck.id) { res.status(403).json({ error: "Forbidden" }); return; }
    }
    const updates: any = { isPatrolling, updatedAt: new Date() };
    if (lat != null && lng != null) {
      updates.lat = lat;
      updates.lng = lng;
      updates.lastLocationAt = new Date();
      updateTruckLocation(truck.id, lat, lng);
    }
    await db.update(towTrucksTable).set(updates).where(eq(towTrucksTable.id, truck.id));
    const updated = await db.query.towTrucksTable.findFirst({ where: eq(towTrucksTable.id, truck.id) });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.patch("/:id/location", requireAuth, requireRole("provider", "driver"), async (req, res) => {
  try {
    const { lat, lng } = req.body;
    if (lat == null || lng == null) { res.status(400).json({ error: "lat and lng required" }); return; }
    const truck = await db.query.towTrucksTable.findFirst({ where: eq(towTrucksTable.id, req.params.id!) });
    if (!truck) { res.status(404).json({ error: "Truck not found" }); return; }
    updateTruckLocation(truck.id, lat, lng);
    await db.update(towTrucksTable).set({ lat, lng, lastLocationAt: new Date(), updatedAt: new Date() }).where(eq(towTrucksTable.id, truck.id));
    res.json({ message: "Location updated" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
