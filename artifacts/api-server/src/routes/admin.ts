import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { providersTable, usersTable, requestsTable, missionsTable, paymentsTable, providerDocumentsTable, ratingsTable, disputesTable } from "@workspace/db/schema";
import { eq, count, sql, desc, and, ne } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";
import { createNotification } from "../lib/notify";
import { logger } from "../lib/logger";

const router = Router();

function safeUser(u: any) {
  if (!u) return null;
  const { passwordHash, ...rest } = u;
  return rest;
}

router.get("/providers", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const { status } = req.query;
    let rows = await db.select().from(providersTable).orderBy(desc(providersTable.createdAt));
    if (status) rows = rows.filter(p => p.status === status);
    const enriched = await Promise.all(rows.map(async (p) => {
      const user = await db.query.usersTable.findFirst({ where: eq(usersTable.id, p.userId) });
      const docs = await db.select().from(providerDocumentsTable).where(eq(providerDocumentsTable.providerId, p.id));
      const missions = await db.select().from(missionsTable).where(eq(missionsTable.providerId, p.id));
      const ratings = await db.select().from(ratingsTable).where(eq(ratingsTable.providerId, p.id));
      const avgRating = ratings.length ? ratings.reduce((s, r) => s + Number(r.rating), 0) / ratings.length : null;
      return {
        ...p,
        totalEarnings: Number(p.totalEarnings),
        user: safeUser(user),
        documents: docs,
        missionCount: missions.length,
        completedMissions: missions.filter(m => m.status === "completed").length,
        cancelledMissions: missions.filter(m => m.status === "cancelled").length,
        averageRating: avgRating ? avgRating.toFixed(1) : null,
        ratingCount: ratings.length,
      };
    }));
    res.json(enriched);
  } catch (err) {
    logger.error("[ADMIN] providers error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/providers/:id", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.id, req.params.id!) });
    if (!provider) { res.status(404).json({ error: "Not found" }); return; }
    const user = await db.query.usersTable.findFirst({ where: eq(usersTable.id, provider.userId) });
    const docs = await db.select().from(providerDocumentsTable).where(eq(providerDocumentsTable.providerId, provider.id));
    const missions = await db.select().from(missionsTable).where(eq(missionsTable.providerId, provider.id)).orderBy(desc(missionsTable.createdAt)).limit(20);
    const ratings = await db.select().from(ratingsTable).where(eq(ratingsTable.providerId, provider.id));
    const avgRating = ratings.length ? ratings.reduce((s, r) => s + Number(r.rating), 0) / ratings.length : null;
    res.json({
      ...provider,
      totalEarnings: Number(provider.totalEarnings),
      user: safeUser(user),
      documents: docs,
      recentMissions: missions.map(m => ({ ...m, priceHT: Number(m.priceHT ?? 0), priceTTC: Number(m.priceTTC ?? 0) })),
      averageRating: avgRating ? avgRating.toFixed(1) : null,
      ratingCount: ratings.length,
    });
  } catch (err) {
    logger.error("[ADMIN] provider detail error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/providers/:id/approve", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    await db.update(providersTable).set({ status: "approved", updatedAt: new Date() }).where(eq(providersTable.id, req.params.id!));
    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.id, req.params.id!) });
    if (provider) {
      await createNotification({ userId: provider.userId, type: "account_approved", title: "Compte approuvé !", body: "Votre compte prestataire est approuvé. Vous pouvez maintenant accepter des missions." });
    }
    logger.info("[ADMIN] Provider approved", { providerId: req.params.id });
    res.json({ ...provider, totalEarnings: Number(provider!.totalEarnings) });
  } catch (err) {
    logger.error("[ADMIN] approve error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/providers/:id/reject", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    await db.update(providersTable).set({ status: "rejected", updatedAt: new Date() }).where(eq(providersTable.id, req.params.id!));
    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.id, req.params.id!) });
    if (provider) {
      await createNotification({ userId: provider.userId, type: "account_rejected", title: "Vérification du compte", body: req.body.reason ?? "Votre demande n'a pas été approuvée pour le moment." });
    }
    logger.info("[ADMIN] Provider rejected", { providerId: req.params.id, reason: req.body.reason });
    res.json({ ...provider, totalEarnings: Number(provider!.totalEarnings) });
  } catch (err) {
    logger.error("[ADMIN] reject error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/providers/:id/suspend", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    await db.update(providersTable).set({ status: "rejected", updatedAt: new Date() }).where(eq(providersTable.id, req.params.id!));
    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.id, req.params.id!) });
    if (provider) {
      await createNotification({ userId: provider.userId, type: "account_suspended", title: "Compte suspendu", body: req.body.reason ?? "Votre compte a été temporairement suspendu." });
    }
    logger.info("[ADMIN] Provider suspended", { providerId: req.params.id });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/users", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const { role, search } = req.query;
    let users = await db.select().from(usersTable).orderBy(desc(usersTable.createdAt));
    if (role) users = users.filter(u => u.role === role);
    if (search) {
      const s = String(search).toLowerCase();
      users = users.filter(u => u.email.toLowerCase().includes(s) || (u.fullName || "").toLowerCase().includes(s));
    }
    const enriched = await Promise.all(users.map(async (u) => {
      const { passwordHash, ...rest } = u;
      const missions = u.role === "client" ? await db.select().from(missionsTable).where(eq(missionsTable.clientId, u.id)) : [];
      return {
        ...rest,
        missionCount: missions.length,
        completedMissions: missions.filter(m => m.status === "completed").length,
      };
    }));
    res.json(enriched);
  } catch (err) {
    logger.error("[ADMIN] users error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/users/:id", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const user = await db.query.usersTable.findFirst({ where: eq(usersTable.id, req.params.id!) });
    if (!user) { res.status(404).json({ error: "Not found" }); return; }
    const { passwordHash, ...rest } = user;
    const missions = await db.select().from(missionsTable)
      .where(user.role === "client" ? eq(missionsTable.clientId, user.id) : eq(missionsTable.providerId, user.id))
      .orderBy(desc(missionsTable.createdAt)).limit(20);
    const requests = user.role === "client" ? await db.select().from(requestsTable).where(eq(requestsTable.clientId, user.id)).orderBy(desc(requestsTable.createdAt)).limit(20) : [];
    res.json({ ...rest, recentMissions: missions.map(m => ({ ...m, priceHT: Number(m.priceHT ?? 0), priceTTC: Number(m.priceTTC ?? 0) })), recentRequests: requests });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

router.patch("/users/:id", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const { fullName, phone, role, suspended } = req.body;
    const updates: any = { updatedAt: new Date() };
    if (fullName !== undefined) updates.fullName = fullName;
    if (phone !== undefined) updates.phone = phone;
    if (role !== undefined) updates.role = role;
    await db.update(usersTable).set(updates).where(eq(usersTable.id, req.params.id!));
    const updated = await db.query.usersTable.findFirst({ where: eq(usersTable.id, req.params.id!) });
    const { passwordHash, ...rest } = updated!;
    logger.info("[ADMIN] User updated", { userId: req.params.id, updates });
    res.json(rest);
  } catch (err) {
    logger.error("[ADMIN] user update error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/users/:id/notify", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const { title, body } = req.body;
    if (!title || !body) { res.status(400).json({ error: "title and body required" }); return; }
    await createNotification({ userId: req.params.id!, type: "admin_message", title, body });
    logger.info("[ADMIN] Notification sent to user", { userId: req.params.id, title });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/users/:id/block", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const { blocked, reason } = req.body;
    const user = await db.query.usersTable.findFirst({ where: eq(usersTable.id, req.params.id!) });
    if (!user) { res.status(404).json({ error: "User not found" }); return; }
    const notif = blocked
      ? { type: "account_suspended" as const, title: "Compte bloqué", body: reason || "Votre compte a été temporairement bloqué par l'administration." }
      : { type: "account_approved" as const, title: "Compte réactivé", body: "Votre compte a été réactivé. Vous pouvez à nouveau utiliser la plateforme." };
    await createNotification({ userId: req.params.id!, ...notif });
    logger.info("[ADMIN] User blocked/unblocked", { userId: req.params.id, blocked, reason });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/users/:id/reset-password", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const { randomBytes } = await import("crypto");
    const tmpPwd = randomBytes(5).toString("hex");
    const hash = await bcrypt.hash(tmpPwd, 12);
    await db.update(usersTable).set({ passwordHash: hash, updatedAt: new Date() }).where(eq(usersTable.id, req.params.id!));
    await createNotification({ userId: req.params.id!, type: "admin_message", title: "Mot de passe réinitialisé", body: `Votre mot de passe temporaire est : ${tmpPwd}` });
    logger.info("[ADMIN] Password reset", { userId: req.params.id });
    res.json({ success: true, tmpPassword: tmpPwd });
  } catch (err) {
    logger.error("[ADMIN] reset-password error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/stats", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const [userCount] = await db.select({ count: count() }).from(usersTable);
    const [providerCount] = await db.select({ count: count() }).from(providersTable);
    const pendingProviders = await db.select().from(providersTable).where(eq(providersTable.status, "pending"));
    const approvedProviders = await db.select().from(providersTable).where(eq(providersTable.status, "approved"));
    const [requestCount] = await db.select({ count: count() }).from(requestsTable);
    const activeRequests = await db.select().from(requestsTable).where(eq(requestsTable.status, "dispatching"));
    const [missionCount] = await db.select({ count: count() }).from(missionsTable);
    const completedMissions = await db.select().from(missionsTable).where(eq(missionsTable.status, "completed"));
    const cancelledMissions = await db.select().from(missionsTable).where(eq(missionsTable.status, "cancelled"));
    const allPayments = await db.select().from(paymentsTable);
    const paidPayments = allPayments.filter(p => p.status === "paid" || p.status === "succeeded");
    const totalRevenue = paidPayments.reduce((sum, p) => sum + Number(p.amount), 0);
    const now = new Date();
    const thisMonthRevenue = paidPayments
      .filter(p => new Date(p.createdAt).getMonth() === now.getMonth() && new Date(p.createdAt).getFullYear() === now.getFullYear())
      .reduce((sum, p) => sum + Number(p.amount), 0);

    const lastMonthRevenue = paidPayments
      .filter(p => {
        const d = new Date(p.createdAt);
        const lm = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
        const ly = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
        return d.getMonth() === lm && d.getFullYear() === ly;
      })
      .reduce((sum, p) => sum + Number(p.amount), 0);

    const allMissions = await db.select().from(missionsTable).orderBy(desc(missionsTable.createdAt));

    const last30days: Record<string, number> = {};
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      last30days[d.toISOString().slice(0, 10)] = 0;
    }
    allMissions.forEach(m => {
      const day = new Date(m.createdAt).toISOString().slice(0, 10);
      if (day in last30days) last30days[day]++;
    });

    const breakdownStats: Record<string, number> = {};
    const allRequests = await db.select().from(requestsTable);
    allRequests.forEach(r => {
      breakdownStats[r.breakdownType] = (breakdownStats[r.breakdownType] || 0) + 1;
    });

    const clientCount = (await db.select().from(usersTable).where(eq(usersTable.role, "client"))).length;

    res.json({
      totalUsers: Number(userCount?.count ?? 0),
      clientCount,
      totalProviders: Number(providerCount?.count ?? 0),
      pendingProviders: pendingProviders.length,
      approvedProviders: approvedProviders.length,
      totalRequests: Number(requestCount?.count ?? 0),
      activeRequests: activeRequests.length,
      totalMissions: Number(missionCount?.count ?? 0),
      completedMissions: completedMissions.length,
      cancelledMissions: cancelledMissions.length,
      totalRevenue,
      revenueThisMonth: thisMonthRevenue,
      revenueLastMonth: lastMonthRevenue,
      revenueGrowth: lastMonthRevenue > 0 ? ((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue * 100).toFixed(1) : null,
      completionRate: Number(missionCount?.count ?? 0) > 0 ? ((completedMissions.length / Number(missionCount?.count ?? 1)) * 100).toFixed(1) : 0,
      failedPayments: allPayments.filter(p => p.status === "failed").length,
      pendingPayments: allPayments.filter(p => p.status === "pending").length,
      missionsPerDay: Object.entries(last30days).map(([date, count]) => ({ date, count })),
      breakdownStats,
    });
  } catch (err) {
    logger.error("[ADMIN] stats error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/missions", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const { status } = req.query;
    let missions = await db.select().from(missionsTable).orderBy(desc(missionsTable.createdAt));
    if (status) missions = missions.filter(m => status === "active" ? ["awaiting_provider_acceptance","accepted","en_route","on_site","in_progress"].includes(m.status) : m.status === status);
    const enriched = await Promise.all(missions.map(async (m) => {
      const client = await db.query.usersTable.findFirst({ where: eq(usersTable.id, m.clientId) });
      const provider = m.providerId ? await db.query.usersTable.findFirst({ where: eq(usersTable.id, m.providerId) }) : null;
      const request = m.requestId ? await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, m.requestId) }) : null;
      const providerProfile = m.providerId ? await db.query.providersTable.findFirst({ where: eq(providersTable.userId, m.providerId) }) : null;
      return {
        ...m,
        priceHT: Number(m.priceHT ?? 0),
        priceTTC: Number(m.priceTTC ?? 0),
        cancelFee: Number(m.cancelFee ?? 0),
        client: client ? safeUser(client) : null,
        provider: provider ? { ...safeUser(provider), companyName: providerProfile?.companyName } : null,
        request,
      };
    }));
    res.json(enriched);
  } catch (err) {
    logger.error("[ADMIN] missions error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/missions/:id", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const mission = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, req.params.id!) });
    if (!mission) { res.status(404).json({ error: "Not found" }); return; }
    const client = await db.query.usersTable.findFirst({ where: eq(usersTable.id, mission.clientId) });
    const provider = mission.providerId ? await db.query.usersTable.findFirst({ where: eq(usersTable.id, mission.providerId) }) : null;
    const request = mission.requestId ? await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, mission.requestId) }) : null;
    const providerProfile = mission.providerId ? await db.query.providersTable.findFirst({ where: eq(providersTable.userId, mission.providerId) }) : null;
    const payment = mission.id ? await db.query.paymentsTable.findFirst({ where: eq(paymentsTable.missionId, mission.id) }) : null;
    res.json({
      ...mission,
      priceHT: Number(mission.priceHT ?? 0),
      priceTTC: Number(mission.priceTTC ?? 0),
      cancelFee: Number(mission.cancelFee ?? 0),
      client: client ? safeUser(client) : null,
      provider: provider ? { ...safeUser(provider), companyName: providerProfile?.companyName } : null,
      request,
      payment: payment ? { ...payment, amount: Number(payment.amount) } : null,
    });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/missions/:id/status", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const { status, reason } = req.body;
    const VALID = ["awaiting_provider_acceptance","accepted","en_route","on_site","in_progress","completed","cancelled"];
    if (!VALID.includes(status)) { res.status(400).json({ error: "Invalid status" }); return; }
    const mission = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, req.params.id!) });
    if (!mission) { res.status(404).json({ error: "Not found" }); return; }
    await db.update(missionsTable).set({ status, updatedAt: new Date() }).where(eq(missionsTable.id, req.params.id!));
    const msg = `Statut mis à jour : ${status}${reason ? ` — ${reason}` : ""}`;
    if (mission.clientId) await createNotification({ userId: mission.clientId, type: "mission_update", title: "Mission mise à jour", body: msg });
    if (mission.providerId) await createNotification({ userId: mission.providerId, type: "mission_update", title: "Mission mise à jour", body: msg });
    logger.info("[ADMIN] Mission status changed", { missionId: req.params.id, status, reason });
    res.json({ success: true, status });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/missions/:id/price", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const { priceTTC, priceHT, reason } = req.body;
    if (!priceTTC && !priceHT) { res.status(400).json({ error: "priceTTC or priceHT required" }); return; }
    const updates: any = { updatedAt: new Date() };
    if (priceTTC !== undefined) updates.priceTTC = String(priceTTC);
    if (priceHT !== undefined) updates.priceHT = String(priceHT);
    await db.update(missionsTable).set(updates).where(eq(missionsTable.id, req.params.id!));
    const mission = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, req.params.id!) });
    if (mission?.clientId) {
      await createNotification({ userId: mission.clientId, type: "mission_update", title: "Prix corrigé", body: reason || `Le prix de votre mission a été ajusté à ${priceTTC ?? priceHT} €.` });
    }
    logger.info("[ADMIN] Mission price updated", { missionId: req.params.id, priceTTC, priceHT, reason });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/missions/:id/cancel", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const { reason } = req.body;
    const mission = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, req.params.id!) });
    if (!mission) { res.status(404).json({ error: "Mission not found" }); return; }
    await db.update(missionsTable).set({ status: "cancelled", updatedAt: new Date() }).where(eq(missionsTable.id, req.params.id!));
    if (mission.clientId) await createNotification({ userId: mission.clientId, type: "mission_cancelled", title: "Mission annulée par l'admin", body: reason || "Votre mission a été annulée par l'administration." });
    if (mission.providerId) await createNotification({ userId: mission.providerId, type: "mission_cancelled", title: "Mission annulée par l'admin", body: reason || "La mission a été annulée par l'administration." });
    logger.info("[ADMIN] Mission cancelled by admin", { missionId: req.params.id, reason });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/payments", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const payments = await db.select().from(paymentsTable).orderBy(desc(paymentsTable.createdAt));
    const enriched = await Promise.all(payments.map(async (p) => {
      const mission = p.missionId ? await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, p.missionId) }) : null;
      const client = mission?.clientId ? await db.query.usersTable.findFirst({ where: eq(usersTable.id, mission.clientId) }) : null;
      return {
        ...p,
        amount: Number(p.amount),
        clientName: client?.fullName || null,
        clientEmail: client?.email || null,
      };
    }));
    res.json(enriched);
  } catch (err) {
    logger.error("[ADMIN] payments error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/documents", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const docs = await db.select().from(providerDocumentsTable).orderBy(desc(providerDocumentsTable.uploadedAt));
    const enriched = await Promise.all(docs.map(async (d) => {
      const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.id, d.providerId) });
      return { ...d, providerName: provider?.companyName || "Inconnu" };
    }));
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// ─────────────────────────────────────────────────────────
// REMBOURSEMENTS — Gestion des paiements & remboursements
// ─────────────────────────────────────────────────────────

router.get("/refunds", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const payments = await db.select().from(paymentsTable).orderBy(desc(paymentsTable.createdAt));
    const enriched = await Promise.all(payments.map(async (p) => {
      const mission = p.missionId ? await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, p.missionId) }) : null;
      const client  = mission?.clientId  ? await db.query.usersTable.findFirst({ where: eq(usersTable.id, mission.clientId) })  : null;
      const provider = p.providerId ? await db.query.providersTable.findFirst({ where: eq(providersTable.id, p.providerId) }) : null;
      const dispute  = p.missionId ? await db.query.disputesTable.findFirst({ where: eq(disputesTable.missionId, p.missionId) }) : null;
      return {
        ...p,
        amount:         Number(p.amount),
        refundedAmount: p.refundedAmount ? Number(p.refundedAmount) : null,
        clientName:     client?.fullName  || null,
        clientEmail:    client?.email     || null,
        providerName:   provider?.companyName || null,
        missionStatus:  mission?.status   || null,
        breakdownType:  null,
        dispute: dispute ? { id: dispute.id, type: dispute.type, status: dispute.status, description: dispute.description, adminNote: dispute.adminNote, createdAt: dispute.createdAt } : null,
      };
    }));
    res.json(enriched);
  } catch (err) {
    logger.error("[ADMIN] refunds list error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/disputes", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const disputes = await db.select().from(disputesTable).orderBy(desc(disputesTable.createdAt));
    const enriched = await Promise.all(disputes.map(async (d) => {
      const mission = await db.query.missionsTable.findFirst({ where: eq(missionsTable.id, d.missionId) });
      const client  = await db.query.usersTable.findFirst({ where: eq(usersTable.id, d.clientId) });
      const payment = await db.query.paymentsTable.findFirst({ where: eq(paymentsTable.missionId, d.missionId) });
      return {
        ...d,
        clientName:  client?.fullName || null,
        clientEmail: client?.email    || null,
        missionStatus: mission?.status || null,
        paymentAmount: payment ? Number(payment.amount) : null,
        paymentStatus: payment?.status || null,
        paymentId:     payment?.id     || null,
      };
    }));
    res.json(enriched);
  } catch (err) {
    logger.error("[ADMIN] disputes list error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/payments/:id/approve", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const { note } = req.body;
    const payment = await db.query.paymentsTable.findFirst({ where: eq(paymentsTable.id, req.params.id!) });
    if (!payment) { res.status(404).json({ error: "Not found" }); return; }
    await db.update(paymentsTable).set({ status: "paid", adminNote: note || null, updatedAt: new Date() }).where(eq(paymentsTable.id, payment.id));
    if (payment.missionId) await db.update(missionsTable).set({ paymentStatus: "paid", updatedAt: new Date() }).where(eq(missionsTable.id, payment.missionId));
    if (payment.clientId) await createNotification({ userId: payment.clientId, type: "payment_confirmed", title: "Paiement confirmé ✓", body: "Votre paiement a été validé par l'administrateur." });
    logger.info("[ADMIN] Payment approved manually", { paymentId: payment.id });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/payments/:id/cancel", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const { reason } = req.body;
    const payment = await db.query.paymentsTable.findFirst({ where: eq(paymentsTable.id, req.params.id!) });
    if (!payment) { res.status(404).json({ error: "Not found" }); return; }
    if (payment.status === "refunded") { res.status(400).json({ error: "Already refunded" }); return; }
    await db.update(paymentsTable).set({ status: "failed", adminNote: reason || null, updatedAt: new Date() }).where(eq(paymentsTable.id, payment.id));
    if (payment.missionId) await db.update(missionsTable).set({ paymentStatus: "failed", updatedAt: new Date() }).where(eq(missionsTable.id, payment.missionId));
    if (payment.clientId) await createNotification({ userId: payment.clientId, type: "payment_cancelled", title: "Paiement annulé", body: reason || "Votre paiement a été annulé par l'administration." });
    logger.warn("[ADMIN] Payment cancelled by admin", { paymentId: payment.id, reason });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/payments/:id/refund", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const { percent, reason } = req.body;
    if (!percent || percent < 1 || percent > 100) {
      res.status(400).json({ error: "percent must be 1–100" }); return;
    }
    const payment = await db.query.paymentsTable.findFirst({ where: eq(paymentsTable.id, req.params.id!) });
    if (!payment) { res.status(404).json({ error: "Not found" }); return; }
    if (payment.status !== "paid") { res.status(400).json({ error: "Payment must be in 'paid' status to refund" }); return; }

    const refundedAmount = Math.round(Number(payment.amount) * (percent / 100) * 100) / 100;
    const newStatus = percent >= 100 ? "refunded" : "paid";

    await db.update(paymentsTable).set({
      status: newStatus as any,
      refundedAmount: String(refundedAmount),
      refundPercent: percent,
      adminNote: reason || null,
      updatedAt: new Date(),
    }).where(eq(paymentsTable.id, payment.id));

    if (percent >= 100 && payment.missionId) {
      await db.update(missionsTable).set({ paymentStatus: "refunded", updatedAt: new Date() }).where(eq(missionsTable.id, payment.missionId));
    }

    if (payment.clientId) {
      await createNotification({
        userId: payment.clientId,
        type: "payment_refunded",
        title: `Remboursement de ${percent}% ✓`,
        body: reason || `Un remboursement de ${percent}% (${refundedAmount.toFixed(2)} €) a été effectué sur votre mission.`,
      });
    }

    logger.info("[ADMIN] Payment refunded", { paymentId: payment.id, percent, refundedAmount, reason });
    res.json({ success: true, refundedAmount, percent });
  } catch (err) {
    logger.error("[ADMIN] refund error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

router.patch("/disputes/:id", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const { status, adminNote } = req.body;
    const dispute = await db.query.disputesTable.findFirst({ where: eq(disputesTable.id, req.params.id!) });
    if (!dispute) { res.status(404).json({ error: "Not found" }); return; }
    const updates: any = { updatedAt: new Date() };
    if (status) updates.status = status;
    if (adminNote !== undefined) updates.adminNote = adminNote;
    const [updated] = await db.update(disputesTable).set(updates).where(eq(disputesTable.id, dispute.id)).returning();
    if (status && ["resolved", "rejected"].includes(status)) {
      await createNotification({
        userId: dispute.clientId,
        type: "dispute_resolved",
        title: status === "resolved" ? "Litige résolu ✓" : "Litige rejeté",
        body: adminNote ?? (status === "resolved" ? "Votre litige a été résolu en votre faveur." : "Votre litige a été examiné et rejeté."),
        data: { disputeId: dispute.id, missionId: dispute.missionId },
      });
    }
    logger.info("[ADMIN] Dispute updated", { disputeId: dispute.id, status, adminNote });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
