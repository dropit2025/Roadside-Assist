import { Router, Request, Response } from "express";
import { db } from "@workspace/db";
import { paymentsTable, missionsTable, providersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { generateId } from "../lib/id";
import { requireAuth, requireRole } from "../lib/auth";
import { createNotification } from "../lib/notify";
import { logPayment, logger, logSecurityEvent, logCritical, logAlert } from "../lib/logger";
import { redisSetNX } from "../lib/redis";
import { paymentRateLimiter } from "../middleware/rateLimiter";

const router = Router();

function getStripe() {
  const key = process.env["STRIPE_SECRET_KEY"];
  if (!key) return null;
  const Stripe = require("stripe");
  return new Stripe(key, { apiVersion: "2024-06-20" });
}

const COMMISSION_RATE = 0.20;
const INSURANCE_FEE = 5_00;

// ─────────────────────────────────────────────────────────
// STRIPE CONNECT — Onboarding prestataire
// ─────────────────────────────────────────────────────────

router.post("/connect/onboard", requireAuth, requireRole("provider"), async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const stripe = getStripe();

    if (!stripe) {
      res.json({
        mock: true,
        url: "mock://stripe-onboarding",
        message: "Stripe non configuré — mode demo",
      });
      return;
    }

    const provider = await db.query.providersTable.findFirst({
      where: eq(providersTable.userId, user.id),
    });

    if (!provider) {
      res.status(404).json({ error: "Provider profile not found" });
      return;
    }

    let stripeAccountId = (provider as any).stripeAccountId;

    if (!stripeAccountId) {
      const account = await stripe.accounts.create({
        type: "express",
        country: "FR",
        email: user.email,
        capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
        business_type: "company",
        metadata: { providerId: provider.id, userId: user.id },
      });

      stripeAccountId = account.id;

      await db
        .update(providersTable)
        .set({ stripeAccountId } as any)
        .where(eq(providersTable.id, provider.id));

      logPayment("Stripe Connect account created", {
        providerId: provider.id,
        stripeAccountId,
      });
    }

    const baseUrl = process.env["REPLIT_DEV_DOMAIN"]
      ? `https://${process.env["REPLIT_DEV_DOMAIN"]}`
      : "http://localhost:3000";

    const accountLink = await stripe.accountLinks.create({
      account: stripeAccountId,
      refresh_url: `${baseUrl}/api/payments/connect/onboard`,
      return_url: `${baseUrl}/api/payments/connect/complete`,
      type: "account_onboarding",
    });

    res.json({ url: accountLink.url });
  } catch (err) {
    logger.error("[STRIPE] Onboarding error", { error: (err as Error).message });
    res.status(500).json({ error: "Failed to create Stripe account" });
  }
});

router.get("/connect/status", requireAuth, requireRole("provider"), async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const stripe = getStripe();

    const provider = await db.query.providersTable.findFirst({
      where: eq(providersTable.userId, user.id),
    });

    if (!provider) {
      res.status(404).json({ error: "Provider not found" });
      return;
    }

    const stripeAccountId = (provider as any).stripeAccountId;

    if (!stripe || !stripeAccountId) {
      res.json({ connected: false, mock: !stripe });
      return;
    }

    const account = await stripe.accounts.retrieve(stripeAccountId);
    res.json({
      connected: account.details_submitted && account.charges_enabled,
      chargesEnabled: account.charges_enabled,
      payoutsEnabled: account.payouts_enabled,
      stripeAccountId,
    });
  } catch (err) {
    logger.error("[STRIPE] Status error", { error: (err as Error).message });
    res.status(500).json({ error: "Failed to fetch Stripe status" });
  }
});

// ─────────────────────────────────────────────────────────
// CHECKOUT — Pré-autorisation + paiement
// ─────────────────────────────────────────────────────────

router.post("/checkout", requireAuth, paymentRateLimiter, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { missionId } = req.body;
    if (!missionId) {
      res.status(400).json({ error: "Missing missionId" });
      return;
    }

    const mission = await db.query.missionsTable.findFirst({
      where: eq(missionsTable.id, missionId),
    });
    if (!mission || mission.clientId !== user.id) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    if (mission.paymentStatus === "paid") {
      res.status(409).json({ error: "This mission is already paid" });
      return;
    }

    const stripe = getStripe();

    if (!stripe) {
      await runMockCheckout(missionId, user.id, mission);
      res.json({
        mock: true,
        url: `mock://payment-success?missionId=${missionId}`,
        sessionId: `mock_${generateId()}`,
      });
      return;
    }

    const provider = await db.query.providersTable.findFirst({
      where: eq(providersTable.id, mission.providerId),
    });

    const stripeAccountId = (provider as any)?.stripeAccountId;
    if (!stripeAccountId) {
      res.status(400).json({ error: "Provider Stripe account not configured" });
      return;
    }

    const amountCents = Math.round(Number(mission.priceTTC) * 100);
    const commissionCents = Math.round(amountCents * COMMISSION_RATE);
    const applicationFee = commissionCents + INSURANCE_FEE;

    const baseUrl = process.env["REPLIT_DEV_DOMAIN"]
      ? `https://${process.env["REPLIT_DEV_DOMAIN"]}`
      : "http://localhost:3000";

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "eur",
            product_data: {
              name: "Service de dépannage TOW&GO",
              description: `Mission #${missionId.slice(0, 8)}`,
            },
            unit_amount: amountCents,
          },
          quantity: 1,
        },
      ],
      payment_intent_data: {
        application_fee_amount: applicationFee,
        transfer_data: { destination: stripeAccountId },
        capture_method: "manual",
        metadata: { missionId, clientId: user.id, providerId: mission.providerId },
      },
      success_url: `${baseUrl}/api/payments/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/api/payments/cancel`,
      metadata: { missionId },
    });

    // Anti double-paiement : vérifier si un paiement existe déjà
    const existingPayment = await db.query.paymentsTable.findFirst({ where: eq(paymentsTable.missionId, missionId) });
    if (existingPayment) {
      if (existingPayment.status === "paid") {
        res.status(409).json({ error: "This mission is already paid", paymentId: existingPayment.id });
        return;
      }
      // Mettre à jour la session Stripe sur l'enregistrement existant
      await db.update(paymentsTable).set({ stripeSessionId: session.id, updatedAt: new Date() }).where(eq(paymentsTable.id, existingPayment.id));
      logPayment("Checkout session updated (existing payment)", { missionId, sessionId: session.id });
    } else {
      const paymentId = generateId();
      await db.insert(paymentsTable).values({
        id: paymentId,
        missionId,
        clientId: user.id,
        providerId: mission.providerId,
        amount: String(Number(mission.priceTTC)),
        status: "processing",
        stripeSessionId: session.id,
      });
    }

    logPayment("Checkout session created", {
      missionId,
      sessionId: session.id,
      amountCents,
      applicationFee,
    });

    res.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    logger.error("[STRIPE] Checkout error", { error: (err as Error).message });
    res.status(500).json({ error: "Failed to create checkout session" });
  }
});

// ─────────────────────────────────────────────────────────
// CAPTURE — Déclencher la capture après acceptation mission
// ─────────────────────────────────────────────────────────

router.post("/capture/:missionId", requireAuth, async (req: Request, res: Response) => {
  try {
    const { missionId } = req.params;
    const user = (req as any).user;

    const mission = await db.query.missionsTable.findFirst({
      where: eq(missionsTable.id, missionId),
    });
    if (!mission) {
      res.status(404).json({ error: "Mission not found" });
      return;
    }
    if (mission.clientId !== user.id && user.role !== "admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const payment = await db.query.paymentsTable.findFirst({
      where: eq(paymentsTable.missionId, missionId),
    });
    if (!payment) {
      res.status(404).json({ error: "No payment found for this mission" });
      return;
    }

    if (payment.status === "paid") {
      res.json({ captured: true, alreadyCaptured: true });
      return;
    }

    const stripe = getStripe();
    if (!stripe) {
      await db.update(paymentsTable).set({ status: "paid" }).where(eq(paymentsTable.missionId, missionId));
      logPayment("Mock capture (no Stripe)", { missionId });
      res.json({ captured: true, mock: true });
      return;
    }

    const paymentIntentId = payment.stripePaymentIntentId;
    if (!paymentIntentId) {
      res.status(400).json({ error: "No PaymentIntent ID on record — pre-auth may not be complete" });
      return;
    }

    const idempotencyKey = `capture:${missionId}`;
    const alreadyCapturing = !(await redisSetNX(idempotencyKey, "1", 3600));
    if (alreadyCapturing) {
      logPayment("Capture duplicate blocked", { missionId, paymentIntentId });
      res.json({ captured: true, duplicate: true });
      return;
    }

    const captured = await stripe.paymentIntents.capture(paymentIntentId);

    await db.update(paymentsTable)
      .set({ status: "paid", updatedAt: new Date() })
      .where(eq(paymentsTable.missionId, missionId));

    await db.update(missionsTable)
      .set({ paymentStatus: "paid", updatedAt: new Date() })
      .where(eq(missionsTable.id, missionId));

    logPayment("PaymentIntent captured", {
      missionId,
      paymentIntentId,
      amount: captured.amount_received / 100,
    });

    await createNotification({
      userId: mission.clientId,
      type: "payment_success",
      title: "Paiement capturé",
      body: `Paiement de ${(captured.amount_received / 100).toFixed(2)} € confirmé.`,
      data: { missionId },
    });

    res.json({ captured: true, amount: captured.amount_received / 100 });
  } catch (err) {
    logger.error("[STRIPE] Capture error", { error: (err as Error).message });
    res.status(500).json({ error: "Capture failed" });
  }
});

// ─────────────────────────────────────────────────────────
// ANNULATION — logique tarifée
// ─────────────────────────────────────────────────────────

router.post("/cancel/:missionId", requireAuth, async (req: Request, res: Response) => {
  try {
    const { missionId } = req.params;
    const user = (req as any).user;

    const mission = await db.query.missionsTable.findFirst({
      where: eq(missionsTable.id, missionId),
    });
    if (!mission) {
      res.status(404).json({ error: "Mission not found" });
      return;
    }
    if (mission.clientId !== user.id) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    let cancelFee = 0;
    const missionPrice = Number(mission.priceTTC);

    switch (mission.status) {
      case "awaiting_provider_acceptance":
        cancelFee = 0;
        break;
      case "accepted":
        cancelFee = 5;
        break;
      case "en_route":
        cancelFee = Math.max(15, missionPrice * 0.20);
        break;
      case "on_site":
        cancelFee = missionPrice;
        break;
      default:
        res.status(400).json({ error: `Cannot cancel mission in status: ${mission.status}` });
        return;
    }

    await db
      .update(missionsTable)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(eq(missionsTable.id, missionId));

    logPayment("Mission cancelled", { missionId, cancelFee, status: mission.status });

    res.json({
      cancelled: true,
      cancelFee,
      message: cancelFee === 0
        ? "Annulation gratuite"
        : `Frais d'annulation : ${cancelFee.toFixed(2)} €`,
    });
  } catch (err) {
    logger.error("[STRIPE] Cancel error", { error: (err as Error).message });
    res.status(500).json({ error: "Cancel failed" });
  }
});

// ─────────────────────────────────────────────────────────
// WEBHOOK Stripe
// ─────────────────────────────────────────────────────────

router.post(
  "/webhook",
  async (req: Request, res: Response) => {
    const stripe = getStripe();
    const webhookSecret = process.env["STRIPE_WEBHOOK_SECRET"];

    if (!stripe || !webhookSecret) {
      res.json({ received: true, mock: true });
      return;
    }

    const sig = req.headers["stripe-signature"] as string;

    let event;
    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        webhookSecret,
      );
    } catch (err) {
      logger.error("[STRIPE] Webhook signature verification failed", {
        error: (err as Error).message,
      });
      res.status(400).json({ error: "Invalid signature" });
      return;
    }

    logPayment("Webhook received", { type: event.type, eventId: event.id });

    const idempotencyKey = `stripe_event:${event.id}`;
    const isNew = await redisSetNX(idempotencyKey, "1", 86400);
    if (!isNew) {
      logPayment("Webhook duplicate ignored", { type: event.type, eventId: event.id });
      res.json({ received: true, duplicate: true });
      return;
    }

    try {
      await handleStripeEvent(event);
    } catch (err) {
      logger.error("[STRIPE] Webhook handler failed", {
        eventId: event.id,
        type: event.type,
        error: (err as Error).message,
      });
      res.status(500).json({ error: "Webhook processing failed" });
      return;
    }

    res.json({ received: true });
  },
);

// ─────────────────────────────────────────────────────────
// COHERENCE — vérification admin
// ─────────────────────────────────────────────────────────

router.get("/coherence", requireAuth, requireRole("admin"), async (req: Request, res: Response) => {
  try {
    const allMissions = await db.select().from(missionsTable);
    const allPayments = await db.select().from(paymentsTable);

    const paymentsByMission = new Map(allPayments.map((p) => [p.missionId, p]));

    const issues: any[] = [];

    for (const mission of allMissions) {
      const payment = paymentsByMission.get(mission.id);

      if (mission.status === "completed" && !payment) {
        issues.push({ type: "completed_no_payment", missionId: mission.id, missionStatus: mission.status });
      }
      if (mission.status === "completed" && payment && payment.status !== "paid") {
        issues.push({ type: "completed_unpaid", missionId: mission.id, missionStatus: mission.status, paymentStatus: payment.status });
      }
      if (mission.paymentStatus === "paid" && payment && payment.status !== "paid") {
        issues.push({ type: "payment_status_mismatch", missionId: mission.id, missionPaymentStatus: mission.paymentStatus, paymentRecordStatus: payment.status });
      }
      if (payment && payment.status === "paid" && mission.paymentStatus !== "paid") {
        issues.push({ type: "payment_not_reflected_on_mission", missionId: mission.id, missionPaymentStatus: mission.paymentStatus, paymentRecordStatus: payment.status });
      }
    }

    const orphanPayments = allPayments.filter((p) => !allMissions.find((m) => m.id === p.missionId));
    for (const op of orphanPayments) {
      issues.push({ type: "orphan_payment", paymentId: op.id, missionId: op.missionId, amount: Number(op.amount) });
    }

    res.json({
      totalMissions: allMissions.length,
      totalPayments: allPayments.length,
      issueCount: issues.length,
      issues,
      checkedAt: new Date().toISOString(),
    });
  } catch (err) {
    logger.error("[PAYMENT] Coherence check error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

// ─────────────────────────────────────────────────────────
// HISTORIQUE
// ─────────────────────────────────────────────────────────

router.get("/history", requireAuth, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    let rows: any[];
    if (user.role === "client") {
      rows = await db
        .select()
        .from(paymentsTable)
        .where(eq(paymentsTable.clientId, user.id));
    } else if (user.role === "provider") {
      rows = await db
        .select()
        .from(paymentsTable)
        .where(eq(paymentsTable.providerId, user.id));
    } else {
      rows = await db.select().from(paymentsTable);
    }
    res.json(rows.map((p) => ({ ...p, amount: Number(p.amount) })));
  } catch (err) {
    logger.error("[PAYMENT] History error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

// ─────────────────────────────────────────────────────────
// Routes success / cancel Stripe redirect
// ─────────────────────────────────────────────────────────

router.get("/success", async (req: Request, res: Response) => {
  const { session_id } = req.query as { session_id?: string };
  logPayment("Checkout success redirect", { sessionId: session_id });
  res.json({ success: true, sessionId: session_id });
});

router.get("/cancel", (_req: Request, res: Response) => {
  logPayment("Checkout cancelled by user", {});
  res.json({ cancelled: true });
});

// ─────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────

async function handleStripeEvent(event: any): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as any;
      const missionId = session.metadata?.missionId;
      if (!missionId) {
        logger.warn("[STRIPE] checkout.session.completed missing missionId", {
          sessionId: session.id,
        });
        return;
      }

      const paymentIntentId = typeof session.payment_intent === "string"
        ? session.payment_intent
        : null;

      const captureMethod = session.payment_intent_data?.capture_method ?? "automatic";
      const isPreAuth = captureMethod === "manual";

      const paymentUpdate: Record<string, any> = {
        status: isPreAuth ? "processing" : "paid",
        updatedAt: new Date(),
      };
      if (paymentIntentId) {
        paymentUpdate["stripePaymentIntentId"] = paymentIntentId;
      }

      await db
        .update(paymentsTable)
        .set(paymentUpdate)
        .where(eq(paymentsTable.stripeSessionId, session.id));

      await db
        .update(missionsTable)
        .set({ paymentStatus: isPreAuth ? "processing" : "paid", updatedAt: new Date() })
        .where(eq(missionsTable.id, missionId));

      const mission = await db.query.missionsTable.findFirst({
        where: eq(missionsTable.id, missionId),
      });
      if (mission) {
        const notifTitle = isPreAuth ? "Pré-autorisation confirmée" : "Paiement confirmé";
        const notifBody = isPreAuth
          ? `Votre carte a été pré-autorisée pour ${Number(mission.priceTTC).toFixed(2)} €. Le débit aura lieu à la fin de la mission.`
          : `Votre paiement de ${Number(mission.priceTTC).toFixed(2)} € a été traité.`;
        await createNotification({
          userId: mission.clientId,
          type: "payment_success",
          title: notifTitle,
          body: notifBody,
          data: { missionId, isPreAuth },
        });
        logPayment("Payment authorized via webhook", {
          missionId,
          sessionId: session.id,
          paymentIntentId,
          isPreAuth,
          amount: Number(mission.priceTTC),
        });
      }
      break;
    }

    case "payment_intent.payment_failed": {
      const pi = event.data.object as any;
      const missionId = pi.metadata?.missionId;
      if (missionId) {
        await db
          .update(paymentsTable)
          .set({ status: "failed", updatedAt: new Date() })
          .where(eq(paymentsTable.missionId, missionId));

        await db
          .update(missionsTable)
          .set({ paymentStatus: "failed", updatedAt: new Date() })
          .where(eq(missionsTable.id, missionId));

        const failedMission = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, missionId) });
        if (failedMission) {
          await createNotification({
            userId: failedMission.clientId,
            type: "payment_failed",
            title: "Échec du paiement",
            body: "Votre paiement a échoué. Veuillez réessayer ou contacter le support.",
            data: { missionId, reason: pi.last_payment_error?.message },
          });
        }

        logPayment("Payment failed — mission paymentStatus updated", {
          missionId,
          reason: pi.last_payment_error?.message,
          code: pi.last_payment_error?.code,
        });
        logCritical("Paiement Stripe échoué — action requise", {
          missionId,
          clientId: failedMission?.clientId,
          amount: pi.amount / 100,
          currency: pi.currency,
          reason: pi.last_payment_error?.message,
          code: pi.last_payment_error?.code,
        });
      }
      break;
    }

    case "account.updated": {
      const account = event.data.object as any;
      logPayment("Stripe Connect account updated", {
        accountId: account.id,
        chargesEnabled: account.charges_enabled,
        payoutsEnabled: account.payouts_enabled,
        detailsSubmitted: account.details_submitted,
      });
      break;
    }

    case "transfer.created": {
      const transfer = event.data.object as any;
      logPayment("Transfer to provider created", {
        transferId: transfer.id,
        amount: transfer.amount / 100,
        destination: transfer.destination,
      });
      break;
    }

    case "payout.paid": {
      const payout = event.data.object as any;
      logPayment("Provider payout sent", {
        payoutId: payout.id,
        amount: payout.amount / 100,
        arrivalDate: payout.arrival_date,
      });
      break;
    }

    default:
      logPayment(`Unhandled webhook type: ${event.type}`, { eventId: event.id });
  }
}

async function runMockCheckout(missionId: string, clientId: string, mission: any) {
  // Anti double-paiement : vérifier existence avant d'insérer
  const existing = await db.query.paymentsTable.findFirst({ where: eq(paymentsTable.missionId, missionId) });
  if (existing) {
    if (existing.status === "paid") {
      logPayment("Mock checkout skipped: already paid", { missionId, paymentId: existing.id });
      return;
    }
    // Mettre à jour l'enregistrement existant plutôt que créer un doublon
    await db.update(paymentsTable).set({ status: "paid", updatedAt: new Date() }).where(eq(paymentsTable.id, existing.id));
    await db.update(missionsTable).set({ paymentStatus: "paid", updatedAt: new Date() }).where(eq(missionsTable.id, missionId));
    logPayment("Mock checkout completed (existing record updated)", { missionId, paymentId: existing.id });
    await createNotification({ userId: clientId, type: "payment_success", title: "Paiement (demo)", body: `Paiement demo traité pour la mission #${missionId.slice(0, 8)}.`, data: { missionId } });
    return;
  }

  const paymentId = generateId();
  await db.insert(paymentsTable).values({
    id: paymentId,
    missionId,
    clientId,
    providerId: mission.providerId,
    amount: String(Number(mission.priceTTC ?? mission.price ?? 0)),
    status: "paid",
    stripeSessionId: `mock_session_${paymentId}`,
  });
  await db.update(missionsTable).set({ paymentStatus: "paid", updatedAt: new Date() }).where(eq(missionsTable.id, missionId));

  await createNotification({
    userId: clientId,
    type: "payment_success",
    title: "Paiement (demo) ✓",
    body: `Paiement demo traité pour la mission #${missionId.slice(0, 8)}.`,
    data: { missionId },
  });

  logPayment("Mock checkout completed", { missionId, paymentId });
}

export default router;
