import { Router } from "express";
import { db } from "@workspace/db";
import { constatsTable, requestsTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { generateId } from "../lib/id";
import { logger } from "../lib/logger";
import nodemailer from "nodemailer";

const router = Router();

function getTransport() {
  const host = process.env["SMTP_HOST"];
  const port = Number(process.env["SMTP_PORT"] || 587);
  const user = process.env["SMTP_USER"];
  const pass = process.env["SMTP_PASS"];
  const from = process.env["SMTP_FROM"] || "noreply@towgo.fr";
  if (!host || !user || !pass) return null;
  return { transport: nodemailer.createTransport({ host, port, auth: { user, pass } }), from };
}

function buildConstatHtml(c: any): string {
  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
  body { font-family: Arial, sans-serif; max-width: 700px; margin: 0 auto; padding: 20px; color: #222; }
  h1 { color: #FF6B35; border-bottom: 2px solid #FF6B35; padding-bottom: 8px; }
  h2 { color: #444; margin-top: 24px; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; }
  td { padding: 8px 12px; border: 1px solid #ddd; vertical-align: top; }
  td:first-child { background: #f5f5f5; font-weight: bold; width: 40%; }
  .party { background: #FFF8F5; border: 1px solid #FF6B35; border-radius: 8px; padding: 16px; margin: 12px 0; }
  .footer { margin-top: 32px; font-size: 12px; color: #888; border-top: 1px solid #eee; padding-top: 12px; }
</style></head>
<body>
<h1>🚗 Constat Amiable TOW&GO</h1>
<p>Généré le ${new Date().toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>

<h2>📍 Accident</h2>
<table>
  <tr><td>Date</td><td>${c.accidentDate || "–"} à ${c.accidentTime || "–"}</td></tr>
  <tr><td>Lieu</td><td>${c.accidentLocation || "–"}</td></tr>
  <tr><td>Nombre de blessés</td><td>${c.nbInjured ?? 0}</td></tr>
  <tr><td>PV de police</td><td>${c.policeReport ? "Oui" : "Non"}</td></tr>
</table>

<h2>🔵 Partie A (déclarant)</h2>
<div class="party">
<table>
  <tr><td>Nom</td><td>${c.aFullName || "–"}</td></tr>
  <tr><td>Adresse</td><td>${c.aAddress || "–"}</td></tr>
  <tr><td>Téléphone</td><td>${c.aPhone || "–"}</td></tr>
  <tr><td>Email</td><td>${c.aEmail || "–"}</td></tr>
  <tr><td>Assurance</td><td>${c.aInsuranceCompany || "–"}</td></tr>
  <tr><td>N° police</td><td>${c.aPolicyNumber || "–"}</td></tr>
  <tr><td>Véhicule</td><td>${[c.aVehicleMake, c.aVehicleModel, c.aVehiclePlate].filter(Boolean).join(" | ") || "–"}</td></tr>
  ${c.aDriverName ? `<tr><td>Conducteur</td><td>${c.aDriverName}</td></tr>` : ""}
</table>
</div>

<h2>🔴 Partie B (autre conducteur)</h2>
<div class="party">
<table>
  <tr><td>Nom</td><td>${c.bFullName || "–"}</td></tr>
  <tr><td>Adresse</td><td>${c.bAddress || "–"}</td></tr>
  <tr><td>Téléphone</td><td>${c.bPhone || "–"}</td></tr>
  <tr><td>Email</td><td>${c.bEmail || "–"}</td></tr>
  <tr><td>Assurance</td><td>${c.bInsuranceCompany || "–"}</td></tr>
  <tr><td>N° police</td><td>${c.bPolicyNumber || "–"}</td></tr>
  <tr><td>Véhicule</td><td>${[c.bVehicleMake, c.bVehicleModel, c.bVehiclePlate].filter(Boolean).join(" | ") || "–"}</td></tr>
  ${c.bDriverName ? `<tr><td>Conducteur</td><td>${c.bDriverName}</td></tr>` : ""}
</table>
</div>

<h2>📋 Circonstances</h2>
<table>
  <tr><td>Description</td><td>${c.circumstances || "–"}</td></tr>
  <tr><td>Responsable présumé</td><td>${c.aResponsible === true ? "Partie A" : c.aResponsible === false ? "Partie B" : "Non déterminé"}</td></tr>
  <tr><td>Dommages</td><td>${c.damagesDescription || "–"}</td></tr>
  <tr><td>Témoins</td><td>${c.witnesses || "Aucun"}</td></tr>
</table>

<div class="footer">
  Constat généré automatiquement via TOW&GO — Assistance routière premium<br>
  Ce document a valeur indicative. Conservez également votre exemplaire papier signé par les deux parties.
</div>
</body>
</html>`;
}

router.post("/", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const { requestId, ...fields } = req.body;
    if (!requestId) { res.status(400).json({ error: "requestId required" }); return; }

    const request = await db.query.requestsTable.findFirst({ where: and(eq(requestsTable.id, requestId), eq(requestsTable.clientId, user.id)) });
    if (!request) { res.status(404).json({ error: "Request not found" }); return; }

    const existing = await db.query.constatsTable.findFirst({ where: and(eq(constatsTable.requestId, requestId), eq(constatsTable.clientId, user.id)) });
    if (existing) {
      const [updated] = await db.update(constatsTable).set({ ...fields, updatedAt: new Date() }).where(eq(constatsTable.id, existing.id)).returning();
      res.json(updated);
    } else {
      const id = generateId();
      const [created] = await db.insert(constatsTable).values({ id, requestId, clientId: user.id, ...fields }).returning();
      res.status(201).json(created);
    }
  } catch (err) {
    logger.error("[CONSTAT] create/update error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/:requestId", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const { requestId } = req.params;
    const constat = await db.query.constatsTable.findFirst({ where: and(eq(constatsTable.requestId, requestId), eq(constatsTable.clientId, user.id)) });
    if (!constat) { res.status(404).json({ error: "Constat not found" }); return; }
    res.json(constat);
  } catch (err) {
    logger.error("[CONSTAT] get error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/:requestId/send", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const { requestId } = req.params;
    const { recipientEmails } = req.body;

    if (!recipientEmails?.length) { res.status(400).json({ error: "recipientEmails required" }); return; }

    const constat = await db.query.constatsTable.findFirst({ where: and(eq(constatsTable.requestId, requestId), eq(constatsTable.clientId, user.id)) });
    if (!constat) { res.status(404).json({ error: "Constat not found" }); return; }

    const html = buildConstatHtml(constat);
    const subject = `Constat amiable TOW&GO — ${constat.accidentDate || new Date().toLocaleDateString("fr-FR")}`;

    const smtp = getTransport();
    if (smtp) {
      await smtp.transport.sendMail({
        from: smtp.from,
        to: recipientEmails.join(", "),
        subject,
        html,
      });
      logger.info("[CONSTAT] Email sent", { requestId, recipients: recipientEmails });
    } else {
      logger.info("[CONSTAT] SMTP not configured — simulating email send", { requestId, recipients: recipientEmails, subject });
    }

    await db.update(constatsTable).set({ status: "sent", sentAt: new Date(), updatedAt: new Date() }).where(eq(constatsTable.id, constat.id));
    res.json({ success: true, sent: recipientEmails, smtpConfigured: !!smtp });
  } catch (err) {
    logger.error("[CONSTAT] send error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
