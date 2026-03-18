import { Router } from "express";
import { db } from "@workspace/db";
import { disputesTable, missionsTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";
import { generateId } from "../lib/id";
import { createNotification } from "../lib/notify";
import { sendPushToAdmins } from "../lib/push";
import { logger } from "../lib/logger";
import { z } from "zod/v4";

const router = Router();

const DISPUTE_TYPES = ["quality_issue", "pricing_issue", "damage", "no_show", "other"] as const;
const DISPUTE_STATUSES = ["open", "under_review", "resolved", "rejected"] as const;

const createDisputeSchema = z.object({
  missionId: z.string().min(1, "missionId required"),
  type: z.enum(DISPUTE_TYPES),
  description: z.string().min(10, "description must be at least 10 characters").max(2000),
});

const updateDisputeSchema = z.object({
  status: z.enum(DISPUTE_STATUSES).optional(),
  adminNote: z.string().max(2000).optional(),
});

// ─────────────────────────────────────────────────────────
// POST / — Ouvrir un litige
// ─────────────────────────────────────────────────────────
router.post("/", requireAuth, requireRole("client"), async (req, res) => {
  try {
    const user = (req as any).user;
    const parsed = createDisputeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Validation error", details: parsed.error.issues });
      return;
    }

    const { missionId, type, description } = parsed.data;

    const mission = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, missionId) });
    if (!mission || mission.clientId !== user.id) {
      res.status(403).json({ error: "Forbidden" }); return;
    }

    if (mission.status === "awaiting_provider_acceptance") {
      res.status(400).json({ error: "Cannot open a dispute on a mission that hasn't started" });
      return;
    }

    const existing = await db.query.disputesTable.findFirst({ where: eq(disputesTable.missionId, missionId) });
    if (existing) {
      res.status(409).json({ error: "A dispute already exists for this mission", existingDispute: existing });
      return;
    }

    const [dispute] = await db.insert(disputesTable).values({
      id: generateId(),
      missionId,
      clientId: user.id,
      type,
      description,
      status: "open",
    }).returning();

    logger.warn("[DISPUTE] New dispute opened", {
      disputeId: dispute!.id,
      missionId,
      type,
      clientId: user.id,
    });

    sendPushToAdmins({
      title: "Nouveau litige ouvert",
      body: `Type: ${type} — Mission #${missionId.slice(0, 8)}`,
      data: { type: "new_dispute", disputeId: dispute!.id, missionId },
    }).catch(() => {});

    res.status(201).json(dispute);
  } catch (err) {
    logger.error("[DISPUTE] create error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

// ─────────────────────────────────────────────────────────
// GET / — Liste des litiges
// ─────────────────────────────────────────────────────────
router.get("/", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    let disputes;

    if (user.role === "admin") {
      disputes = await db.select().from(disputesTable).orderBy(sql`${disputesTable.createdAt} desc`);
    } else {
      disputes = await db.select().from(disputesTable)
        .where(eq(disputesTable.clientId, user.id))
        .orderBy(sql`${disputesTable.createdAt} desc`);
    }

    res.json(disputes);
  } catch (err) {
    logger.error("[DISPUTE] list error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

// ─────────────────────────────────────────────────────────
// GET /:id — Détail litige
// ─────────────────────────────────────────────────────────
router.get("/:id", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const dispute = await db.query.disputesTable.findFirst({ where: eq(disputesTable.id, req.params.id!) });
    if (!dispute) { res.status(404).json({ error: "Not found" }); return; }
    if (user.role !== "admin" && dispute.clientId !== user.id) {
      res.status(403).json({ error: "Forbidden" }); return;
    }
    res.json(dispute);
  } catch (err) {
    logger.error("[DISPUTE] get error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

// ─────────────────────────────────────────────────────────
// PATCH /:id — Résolution admin
// ─────────────────────────────────────────────────────────
router.patch("/:id", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const parsed = updateDisputeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Validation error", details: parsed.error.issues });
      return;
    }

    const dispute = await db.query.disputesTable.findFirst({ where: eq(disputesTable.id, req.params.id!) });
    if (!dispute) { res.status(404).json({ error: "Not found" }); return; }

    const updates: any = { updatedAt: new Date() };
    if (parsed.data.status) updates.status = parsed.data.status;
    if (parsed.data.adminNote !== undefined) updates.adminNote = parsed.data.adminNote;

    const [updated] = await db.update(disputesTable).set(updates).where(eq(disputesTable.id, dispute.id)).returning();

    if (parsed.data.status && ["resolved", "rejected"].includes(parsed.data.status)) {
      await createNotification({
        userId: dispute.clientId,
        type: "dispute_resolved",
        title: parsed.data.status === "resolved" ? "Litige résolu ✓" : "Litige rejeté",
        body: parsed.data.adminNote ?? (parsed.data.status === "resolved" ? "Votre litige a été résolu." : "Votre litige a été rejeté après examen."),
        data: { disputeId: dispute.id, missionId: dispute.missionId },
      });
    }

    logger.info("[DISPUTE] updated by admin", { disputeId: dispute.id, updates });
    res.json(updated);
  } catch (err) {
    logger.error("[DISPUTE] update error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
