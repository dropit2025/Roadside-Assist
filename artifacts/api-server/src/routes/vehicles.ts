import { Router } from "express";
import { db } from "@workspace/db";
import { vehiclesTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";
import { generateId } from "../lib/id";

const router = Router();

router.get("/", requireAuth, requireRole("client"), async (req, res) => {
  try {
    const user = (req as any).user;
    const vehicles = await db.select().from(vehiclesTable).where(eq(vehiclesTable.userId, user.id));
    res.json(vehicles);
  } catch (err) { console.error(err); res.status(500).json({ error: "Server error" }); }
});

router.post("/", requireAuth, requireRole("client"), async (req, res) => {
  try {
    const user = (req as any).user;
    const { brand, model, licensePlate, color, year } = req.body;
    if (!brand || !model || !licensePlate) { res.status(400).json({ error: "brand, model and licensePlate are required" }); return; }
    const [v] = await db.insert(vehiclesTable).values({
      id: generateId(), userId: user.id, brand, model,
      licensePlate: licensePlate.toUpperCase(), color: color || null, year: year ? Number(year) : null,
    }).returning();
    res.status(201).json(v);
  } catch (err) { console.error(err); res.status(500).json({ error: "Server error" }); }
});

router.patch("/:id", requireAuth, requireRole("client"), async (req, res) => {
  try {
    const user = (req as any).user;
    const v = await db.query.vehiclesTable.findFirst({ where: eq(vehiclesTable.id, req.params.id!) });
    if (!v || v.userId !== user.id) { res.status(403).json({ error: "Forbidden" }); return; }
    const { brand, model, licensePlate, color, year } = req.body;
    const [updated] = await db.update(vehiclesTable).set({
      brand: brand ?? v.brand, model: model ?? v.model,
      licensePlate: licensePlate ? licensePlate.toUpperCase() : v.licensePlate,
      color: color !== undefined ? color : v.color,
      year: year !== undefined ? Number(year) : v.year,
      updatedAt: new Date(),
    }).where(eq(vehiclesTable.id, v.id)).returning();
    res.json(updated);
  } catch (err) { console.error(err); res.status(500).json({ error: "Server error" }); }
});

router.delete("/:id", requireAuth, requireRole("client"), async (req, res) => {
  try {
    const user = (req as any).user;
    const v = await db.query.vehiclesTable.findFirst({ where: eq(vehiclesTable.id, req.params.id!) });
    if (!v || v.userId !== user.id) { res.status(403).json({ error: "Forbidden" }); return; }
    await db.delete(vehiclesTable).where(eq(vehiclesTable.id, v.id));
    res.json({ message: "Deleted" });
  } catch (err) { console.error(err); res.status(500).json({ error: "Server error" }); }
});

export default router;
