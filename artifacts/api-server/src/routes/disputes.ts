import { Router } from "express";
import { db } from "@workspace/db";
import { disputesTable, missionsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";
import { generateId } from "../lib/id";

const router = Router();

router.post("/", requireAuth, requireRole("client"), async (req, res) => {
  try {
    const user = (req as any).user;
    const { missionId, type, description } = req.body;
    if (!missionId || !type || !description) { res.status(400).json({ error: "missionId, type, description required" }); return; }
    const mission = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, missionId) });
    if (!mission || mission.clientId !== user.id) { res.status(403).json({ error: "Forbidden" }); return; }
    const [d] = await db.insert(disputesTable).values({ id: generateId(), missionId, clientId: user.id, type, description }).returning();
    res.status(201).json(d);
  } catch (err) { console.error(err); res.status(500).json({ error: "Server error" }); }
});

router.get("/", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    let disputes;
    if (user.role === "admin") {
      disputes = await db.select().from(disputesTable);
    } else {
      disputes = await db.select().from(disputesTable).where(eq(disputesTable.clientId, user.id));
    }
    res.json(disputes);
  } catch (err) { console.error(err); res.status(500).json({ error: "Server error" }); }
});

export default router;
