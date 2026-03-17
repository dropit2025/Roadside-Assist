import { Router } from "express";
import { db } from "@workspace/db";
import { notificationsTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const notifications = await db.select().from(notificationsTable)
      .where(eq(notificationsTable.userId, user.id))
      .orderBy(sql`${notificationsTable.createdAt} desc`)
      .limit(50);
    res.json(notifications);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.patch("/:id/read", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    await db.update(notificationsTable)
      .set({ isRead: true })
      .where(eq(notificationsTable.id, req.params.id!));
    const n = await db.query.notificationsTable.findFirst({ where: eq(notificationsTable.id, req.params.id!) });
    res.json(n);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.patch("/read-all", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    await db.update(notificationsTable).set({ isRead: true }).where(eq(notificationsTable.userId, user.id));
    res.json({ message: "All notifications marked as read" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
