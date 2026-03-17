import { Router } from "express";
import { db } from "@workspace/db";
import { paymentsTable, missionsTable } from "@workspace/db/schema";
import { eq, or } from "drizzle-orm";
import { generateId } from "../lib/id";
import { requireAuth } from "../lib/auth";
import { createNotification } from "../lib/notify";

const router = Router();

// Mock checkout - creates a payment record and returns a mock URL
router.post("/checkout", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const { missionId } = req.body;
    if (!missionId) { res.status(400).json({ error: "Missing missionId" }); return; }

    const mission = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, missionId) });
    if (!mission || mission.clientId !== user.id) {
      res.status(403).json({ error: "Forbidden" }); return;
    }

    // Create a payment record (mock - no real Stripe)
    const paymentId = generateId();
    await db.insert(paymentsTable).values({
      id: paymentId,
      missionId,
      clientId: user.id,
      providerId: mission.providerId,
      amount: mission.price,
      status: "processing",
      stripeSessionId: `mock_session_${paymentId}`,
    });

    // Simulate instant payment success for demo
    await db.update(paymentsTable).set({ status: "paid" }).where(eq(paymentsTable.id, paymentId));
    await db.update(missionsTable).set({ paymentStatus: "paid", updatedAt: new Date() }).where(eq(missionsTable.id, missionId));

    await createNotification({
      userId: user.id,
      type: "payment_success",
      title: "Payment Successful",
      body: `Your payment of €${Number(mission.price).toFixed(2)} has been processed.`,
      data: { missionId },
    });

    res.json({
      url: `mock://payment-success?missionId=${missionId}`,
      sessionId: `mock_session_${paymentId}`,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/webhook", async (req, res) => {
  // Stripe webhook handler - mock for now
  res.json({ message: "Webhook received" });
});

router.get("/history", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    let rows: any[];
    if (user.role === "client") {
      rows = await db.select().from(paymentsTable).where(eq(paymentsTable.clientId, user.id));
    } else if (user.role === "provider") {
      rows = await db.select().from(paymentsTable).where(eq(paymentsTable.providerId, user.id));
    } else {
      rows = await db.select().from(paymentsTable);
    }
    res.json(rows.map(p => ({ ...p, amount: Number(p.amount) })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
