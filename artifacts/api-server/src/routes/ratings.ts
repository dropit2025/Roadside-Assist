import { Router } from "express";
import { db } from "@workspace/db";
import { ratingsTable, missionsTable, providersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";
import { generateId } from "../lib/id";
import { sql } from "drizzle-orm";

const router = Router();

router.post("/:missionId/rating", requireAuth, requireRole("client"), async (req, res) => {
  try {
    const user = (req as any).user;
    const { missionId } = req.params;

    const mission = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, missionId!) });
    if (!mission) { res.status(404).json({ error: "Mission not found" }); return; }
    if (mission.clientId !== user.id) { res.status(403).json({ error: "Forbidden" }); return; }
    if (mission.status !== "completed") { res.status(400).json({ error: "Mission must be completed first" }); return; }
    if (mission.paymentStatus !== "paid") { res.status(400).json({ error: "Mission must be paid first" }); return; }

    const existing = await db.query.ratingsTable.findFirst({ where: eq(ratingsTable.missionId, missionId!) });
    if (existing) { res.status(409).json({ error: "Already rated" }); return; }

    const { score, comment } = req.body;
    if (!score || score < 1 || score > 5) { res.status(400).json({ error: "Score must be 1-5" }); return; }

    const [rating] = await db.insert(ratingsTable).values({
      id: generateId(),
      missionId: missionId!,
      clientId: user.id,
      providerId: mission.providerId,
      score: Number(score),
      comment: comment || null,
    }).returning();

    const allRatings = await db.select({ score: ratingsTable.score })
      .from(ratingsTable)
      .where(eq(ratingsTable.providerId, mission.providerId));
    const avg = allRatings.reduce((sum, r) => sum + r.score, 0) / allRatings.length;

    await db.update(providersTable)
      .set({ rating: avg, updatedAt: new Date() } as any)
      .where(eq(providersTable.id, mission.providerId));

    res.status(201).json(rating);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/:missionId/rating", requireAuth, async (req, res) => {
  try {
    const { missionId } = req.params;
    const rating = await db.query.ratingsTable.findFirst({ where: eq(ratingsTable.missionId, missionId!) });
    if (!rating) { res.status(404).json({ error: "Not rated yet" }); return; }
    res.json(rating);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
