import { Router } from "express";
import { db } from "@workspace/db";
import { missionReportsTable, missionsTable, providersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";
import { generateId } from "../lib/id";

const router = Router({ mergeParams: true });

router.post("/report", requireAuth, requireRole("provider"), async (req, res) => {
  try {
    const user = (req as any).user;
    const { missionId } = req.params as { missionId: string };
    const mission = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, missionId) });
    if (!mission) { res.status(404).json({ error: "Mission not found" }); return; }
    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.userId, user.id) });
    if (!provider || mission.providerId !== provider.id) { res.status(403).json({ error: "Forbidden" }); return; }
    const existing = await db.query.missionReportsTable.findFirst({ where: eq(missionReportsTable.missionId, missionId) });
    if (existing) { res.status(409).json({ error: "Report already submitted" }); return; }
    const { serviceDescription, laborCost, partsCost, photos } = req.body;
    if (!serviceDescription) { res.status(400).json({ error: "serviceDescription is required" }); return; }
    const [report] = await db.insert(missionReportsTable).values({
      id: generateId(), missionId, providerId: user.id,
      serviceDescription, laborCost: String(laborCost || 0), partsCost: String(partsCost || 0),
      photos: photos || [],
    }).returning();
    res.status(201).json(report);
  } catch (err) { console.error(err); res.status(500).json({ error: "Server error" }); }
});

router.get("/report", requireAuth, async (req, res) => {
  try {
    const { missionId } = req.params as { missionId: string };
    const report = await db.query.missionReportsTable.findFirst({ where: eq(missionReportsTable.missionId, missionId) });
    if (!report) { res.status(404).json({ error: "Not found" }); return; }
    res.json({ ...report, laborCost: Number(report.laborCost), partsCost: Number(report.partsCost) });
  } catch (err) { console.error(err); res.status(500).json({ error: "Server error" }); }
});

export default router;
