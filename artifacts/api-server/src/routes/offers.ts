import { Router } from "express";
import { db } from "@workspace/db";
import { offersTable, requestsTable, missionsTable, providersTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { generateId } from "../lib/id";
import { requireAuth, requireRole } from "../lib/auth";
import { createNotification } from "../lib/notify";

const router = Router({ mergeParams: true });

router.get("/", requireAuth, async (req, res) => {
  try {
    const { requestId } = req.params as { requestId: string };
    const offers = await db.select().from(offersTable).where(eq(offersTable.requestId, requestId));
    const enriched = await Promise.all(offers.map(async (o) => {
      const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.id, o.providerId) });
      return { ...o, price: Number(o.price), provider: provider ?? null };
    }));
    res.json(enriched);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/", requireAuth, requireRole("provider"), async (req, res) => {
  try {
    const user = (req as any).user;
    const { requestId } = req.params as { requestId: string };
    const { price, estimatedArrivalMinutes, message } = req.body;
    if (price == null || estimatedArrivalMinutes == null) {
      res.status(400).json({ error: "Missing required fields" }); return;
    }

    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.userId, user.id) });
    if (!provider || provider.status !== "approved") {
      res.status(403).json({ error: "Provider not approved" }); return;
    }

    const request = await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, requestId) });
    if (!request || request.status !== "offers_open") {
      res.status(400).json({ error: "Request not accepting offers" }); return;
    }

    const id = generateId();
    await db.insert(offersTable).values({
      id,
      requestId,
      providerId: provider.id,
      price: price.toString(),
      estimatedArrivalMinutes,
      message: message ?? null,
      isAccepted: false,
    });

    await createNotification({
      userId: request.clientId,
      type: "new_offer",
      title: "New Offer Received",
      body: `${provider.companyName} sent you an offer for ${price}€`,
      data: { requestId, offerId: id },
    });

    const offer = await db.query.offersTable.findFirst({ where: eq(offersTable.id, id) });
    res.status(201).json({ ...offer, price: Number(offer!.price), provider });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/:offerId/accept", requireAuth, requireRole("client"), async (req, res) => {
  try {
    const user = (req as any).user;
    const { requestId, offerId } = req.params as { requestId: string; offerId: string };

    const request = await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, requestId) });
    if (!request || request.clientId !== user.id) {
      res.status(403).json({ error: "Forbidden" }); return;
    }

    const offer = await db.query.offersTable.findFirst({ where: eq(offersTable.id, offerId) });
    if (!offer || offer.requestId !== requestId) {
      res.status(404).json({ error: "Offer not found" }); return;
    }

    // Mark offer accepted, update request status, create mission
    await db.update(offersTable).set({ isAccepted: true }).where(eq(offersTable.id, offerId));
    await db.update(requestsTable).set({ status: "offer_selected", updatedAt: new Date() }).where(eq(requestsTable.id, requestId));

    const missionId = generateId();
    await db.insert(missionsTable).values({
      id: missionId,
      requestId,
      offerId,
      clientId: user.id,
      providerId: offer.providerId,
      status: "awaiting_provider_acceptance",
      price: offer.price,
      paymentStatus: "unpaid",
    });

    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.id, offer.providerId) });

    await createNotification({
      userId: provider!.userId,
      type: "offer_accepted",
      title: "Your offer was accepted!",
      body: `A client accepted your offer. Mission #${missionId.slice(0, 8)} is awaiting your confirmation.`,
      data: { missionId },
    });

    const mission = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, missionId) });
    res.json({ ...mission, price: Number(mission!.price) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
