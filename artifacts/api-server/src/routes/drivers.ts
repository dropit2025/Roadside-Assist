import { Router } from "express";
import { db } from "@workspace/db";
import { driversTable, providersTable, usersTable, towTrucksTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { generateId } from "../lib/id";
import { requireAuth, requireRole } from "../lib/auth";
import bcrypt from "bcryptjs";
import { signToken } from "../lib/auth";

const router = Router();

function getProvider(userId: string) {
  return db.query.providersTable.findFirst({ where: eq(providersTable.userId, userId) });
}

router.get("/", requireAuth, requireRole("provider", "admin"), async (req, res) => {
  try {
    const user = (req as any).user;
    let provider;
    if (user.role === "provider") {
      provider = await getProvider(user.id);
      if (!provider) { res.status(404).json({ error: "No provider profile" }); return; }
    }
    const drivers = provider
      ? await db.select({
          driver: driversTable,
          user: { id: usersTable.id, fullName: usersTable.fullName, email: usersTable.email, phone: usersTable.phone, role: usersTable.role },
          truck: { id: towTrucksTable.id, name: towTrucksTable.name, licensePlate: towTrucksTable.licensePlate, type: towTrucksTable.type },
        })
          .from(driversTable)
          .leftJoin(usersTable, eq(driversTable.userId, usersTable.id))
          .leftJoin(towTrucksTable, eq(driversTable.truckId, towTrucksTable.id))
          .where(eq(driversTable.providerId, provider.id))
      : await db.select({
          driver: driversTable,
          user: { id: usersTable.id, fullName: usersTable.fullName, email: usersTable.email, phone: usersTable.phone, role: usersTable.role },
          truck: { id: towTrucksTable.id, name: towTrucksTable.name, licensePlate: towTrucksTable.licensePlate, type: towTrucksTable.type },
        })
          .from(driversTable)
          .leftJoin(usersTable, eq(driversTable.userId, usersTable.id))
          .leftJoin(towTrucksTable, eq(driversTable.truckId, towTrucksTable.id));

    res.json(drivers);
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

    const { fullName, email, password, phone, truckId, licenseNumber, licenseExpiry } = req.body;
    if (!fullName || !email || !password) {
      res.status(400).json({ error: "fullName, email and password are required" });
      return;
    }

    const existing = await db.query.usersTable.findFirst({ where: eq(usersTable.email, email) });
    if (existing) { res.status(400).json({ error: "Email already registered" }); return; }

    if (truckId) {
      const truck = await db.query.towTrucksTable.findFirst({
        where: and(eq(towTrucksTable.id, truckId), eq(towTrucksTable.providerId, provider.id)),
      });
      if (!truck) { res.status(400).json({ error: "Truck not found or not yours" }); return; }
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userId = generateId();
    await db.insert(usersTable).values({
      id: userId,
      email,
      passwordHash,
      fullName,
      phone: phone ?? null,
      role: "driver",
    });

    const driverId = generateId();
    await db.insert(driversTable).values({
      id: driverId,
      userId,
      providerId: provider.id,
      truckId: truckId ?? null,
      licenseNumber: licenseNumber ?? null,
      licenseExpiry: licenseExpiry ? new Date(licenseExpiry) : null,
      status: "active",
      isOnDuty: false,
    });

    const driverUser = await db.query.usersTable.findFirst({ where: eq(usersTable.id, userId) });
    const driverRecord = await db.query.driversTable.findFirst({ where: eq(driversTable.id, driverId) });
    const token = signToken(userId, "driver");

    res.status(201).json({
      user: { ...driverUser, passwordHash: undefined },
      driver: driverRecord,
      token,
    });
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

    const driver = await db.query.driversTable.findFirst({
      where: and(eq(driversTable.id, req.params.id!), eq(driversTable.providerId, provider.id)),
    });
    if (!driver) { res.status(404).json({ error: "Driver not found" }); return; }

    const { truckId, licenseNumber, licenseExpiry, status } = req.body;
    const updates: any = { updatedAt: new Date() };
    if (truckId !== undefined) updates.truckId = truckId;
    if (licenseNumber !== undefined) updates.licenseNumber = licenseNumber;
    if (licenseExpiry !== undefined) updates.licenseExpiry = new Date(licenseExpiry);
    if (status !== undefined) updates.status = status;

    await db.update(driversTable).set(updates).where(eq(driversTable.id, driver.id));
    const updated = await db.query.driversTable.findFirst({ where: eq(driversTable.id, driver.id) });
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

    const driver = await db.query.driversTable.findFirst({
      where: and(eq(driversTable.id, req.params.id!), eq(driversTable.providerId, provider.id)),
    });
    if (!driver) { res.status(404).json({ error: "Driver not found" }); return; }
    await db.delete(driversTable).where(eq(driversTable.id, driver.id));
    res.json({ message: "Driver removed" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/me", requireAuth, requireRole("driver"), async (req, res) => {
  try {
    const user = (req as any).user;
    const driver = await db.query.driversTable.findFirst({ where: eq(driversTable.userId, user.id) });
    if (!driver) { res.status(404).json({ error: "Driver profile not found" }); return; }
    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.id, driver.providerId) });
    const truck = driver.truckId
      ? await db.query.towTrucksTable.findFirst({ where: eq(towTrucksTable.id, driver.truckId) })
      : null;
    res.json({ driver, provider, truck, user: { ...user, passwordHash: undefined } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.patch("/me/duty", requireAuth, requireRole("driver"), async (req, res) => {
  try {
    const user = (req as any).user;
    const driver = await db.query.driversTable.findFirst({ where: eq(driversTable.userId, user.id) });
    if (!driver) { res.status(404).json({ error: "Driver profile not found" }); return; }
    const { isOnDuty } = req.body;
    await db.update(driversTable).set({ isOnDuty, updatedAt: new Date() }).where(eq(driversTable.id, driver.id));
    if (driver.truckId) {
      await db.update(towTrucksTable).set({ isPatrolling: isOnDuty, updatedAt: new Date() }).where(eq(towTrucksTable.id, driver.truckId));
    }
    const updated = await db.query.driversTable.findFirst({ where: eq(driversTable.id, driver.id) });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
