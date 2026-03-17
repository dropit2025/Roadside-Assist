import { Router } from "express";
import { db } from "@workspace/db";
import { emergencyContactsTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { generateId } from "../lib/id";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const contacts = await db.select().from(emergencyContactsTable)
      .where(and(eq(emergencyContactsTable.userId, user.id), eq(emergencyContactsTable.isActive, true)));
    res.json(contacts);
  } catch (err) { console.error(err); res.status(500).json({ error: "Server error" }); }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const { name, phone } = req.body;
    if (!name || !phone) { res.status(400).json({ error: "name and phone are required" }); return; }
    const [c] = await db.insert(emergencyContactsTable).values({ id: generateId(), userId: user.id, name, phone }).returning();
    res.status(201).json(c);
  } catch (err) { console.error(err); res.status(500).json({ error: "Server error" }); }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const c = await db.query.emergencyContactsTable.findFirst({ where: eq(emergencyContactsTable.id, req.params.id!) });
    if (!c || c.userId !== user.id) { res.status(403).json({ error: "Forbidden" }); return; }
    await db.update(emergencyContactsTable).set({ isActive: false }).where(eq(emergencyContactsTable.id, c.id));
    res.json({ message: "Deleted" });
  } catch (err) { console.error(err); res.status(500).json({ error: "Server error" }); }
});

export default router;
