import { Router } from "express";
import { db } from "@workspace/db";
import { messagesTable, missionsTable, providersTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { generateId } from "../lib/id";
import { broadcastToMission } from "../lib/websocket";

const router = Router({ mergeParams: true });

router.get("/", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const { missionId } = req.params as { missionId: string };

    const mission = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, missionId) });
    if (!mission) { res.status(404).json({ error: "Mission not found" }); return; }

    let authorized = mission.clientId === user.id;
    if (!authorized && user.role === "provider") {
      const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.userId, user.id) });
      authorized = !!provider && mission.providerId === provider.id;
    }
    if (!authorized && user.role !== "admin") { res.status(403).json({ error: "Forbidden" }); return; }

    if (mission.paymentStatus !== "paid") {
      res.status(403).json({ error: "Chat is only available after payment" });
      return;
    }

    const msgs = await db.select().from(messagesTable)
      .where(eq(messagesTable.missionId, missionId))
      .orderBy(messagesTable.createdAt);

    res.json(msgs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const { missionId } = req.params as { missionId: string };

    const mission = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, missionId) });
    if (!mission) { res.status(404).json({ error: "Mission not found" }); return; }

    let authorized = mission.clientId === user.id;
    if (!authorized && user.role === "provider") {
      const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.userId, user.id) });
      authorized = !!provider && mission.providerId === provider.id;
    }
    if (!authorized) { res.status(403).json({ error: "Forbidden" }); return; }

    if (mission.paymentStatus !== "paid") {
      res.status(403).json({ error: "Chat is only available after payment" });
      return;
    }

    const { content, imageUrl } = req.body;
    if (!content && !imageUrl) {
      res.status(400).json({ error: "Message must have content or image" });
      return;
    }

    if (content) {
      const forbidden = /((\+?1?[-.\s]?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4})|([\w.+-]+@[\w-]+\.[a-z]{2,})|(@[\w]+)|((https?:\/\/|www\.)\S+))/gi;
      if (forbidden.test(content)) {
        res.status(400).json({ error: "Sharing contact information is not allowed for your safety." });
        return;
      }
    }

    const [msg] = await db.insert(messagesTable).values({
      id: generateId(),
      missionId,
      senderId: user.id,
      content: content || null,
      imageUrl: imageUrl || null,
    }).returning();

    broadcastToMission(missionId, {
      type: "new_message",
      missionId,
      message: msg,
    });

    res.status(201).json(msg);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
