import { Router } from "express";
import { db } from "@workspace/db";
import { providerDocumentsTable, providersTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { generateId } from "../lib/id";
import { requireAuth, requireRole } from "../lib/auth";

const router = Router();

function getProvider(userId: string) {
  return db.query.providersTable.findFirst({ where: eq(providersTable.userId, userId) });
}

router.get("/", requireAuth, requireRole("provider", "admin"), async (req, res) => {
  try {
    const user = (req as any).user;
    if (user.role === "provider") {
      const provider = await getProvider(user.id);
      if (!provider) { res.status(404).json({ error: "No provider profile" }); return; }
      const docs = await db.select().from(providerDocumentsTable).where(eq(providerDocumentsTable.providerId, provider.id));
      res.json(docs.map(d => ({ ...d, fileBase64: undefined })));
    } else {
      const providerId = req.query.providerId as string;
      const where = providerId ? eq(providerDocumentsTable.providerId, providerId) : undefined;
      const docs = where
        ? await db.select().from(providerDocumentsTable).where(where)
        : await db.select().from(providerDocumentsTable);
      res.json(docs.map(d => ({ ...d, fileBase64: undefined })));
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/", requireAuth, requireRole("provider"), async (req, res) => {
  try {
    const user = (req as any).user;
    const provider = await getProvider(user.id);
    if (!provider) { res.status(404).json({ error: "No provider profile" }); return; }
    const { type, label, fileUrl, fileBase64, fileName, mimeType, expiresAt } = req.body;
    if (!type || !label) {
      res.status(400).json({ error: "type and label are required" });
      return;
    }
    if (!fileUrl && !fileBase64) {
      res.status(400).json({ error: "fileUrl or fileBase64 is required" });
      return;
    }
    const id = generateId();
    await db.insert(providerDocumentsTable).values({
      id,
      providerId: provider.id,
      userId: user.id,
      type,
      label,
      fileUrl: fileUrl ?? null,
      fileBase64: fileBase64 ?? null,
      fileName: fileName ?? null,
      mimeType: mimeType ?? null,
      status: "pending",
      expiresAt: expiresAt ? new Date(expiresAt) : null,
    });
    const doc = await db.query.providerDocumentsTable.findFirst({ where: eq(providerDocumentsTable.id, id) });
    await checkAndMarkDocumentsComplete(provider.id);
    res.status(201).json({ ...doc, fileBase64: undefined });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.delete("/:id", requireAuth, requireRole("provider"), async (req, res) => {
  try {
    const user = (req as any).user;
    const provider = await getProvider(user.id);
    if (!provider) { res.status(404).json({ error: "No provider profile" }); return; }
    const doc = await db.query.providerDocumentsTable.findFirst({
      where: and(eq(providerDocumentsTable.id, req.params.id!), eq(providerDocumentsTable.providerId, provider.id)),
    });
    if (!doc) { res.status(404).json({ error: "Document not found" }); return; }
    await db.delete(providerDocumentsTable).where(eq(providerDocumentsTable.id, doc.id));
    res.json({ message: "Deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.patch("/:id/review", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;
    const doc = await db.query.providerDocumentsTable.findFirst({ where: eq(providerDocumentsTable.id, req.params.id!) });
    if (!doc) { res.status(404).json({ error: "Document not found" }); return; }
    await db.update(providerDocumentsTable).set({
      status,
      rejectionReason: rejectionReason ?? null,
      updatedAt: new Date(),
    }).where(eq(providerDocumentsTable.id, doc.id));
    await checkAndMarkDocumentsComplete(doc.providerId);
    const updated = await db.query.providerDocumentsTable.findFirst({ where: eq(providerDocumentsTable.id, doc.id) });
    res.json({ ...updated, fileBase64: undefined });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

async function checkAndMarkDocumentsComplete(providerId: string) {
  const docs = await db.select().from(providerDocumentsTable).where(eq(providerDocumentsTable.providerId, providerId));
  const requiredTypes = ["kbis", "professional_insurance", "professional_card"];
  const hasAll = requiredTypes.every(rt => docs.some(d => d.type === rt));
  const allApproved = requiredTypes.every(rt => docs.some(d => d.type === rt && d.status === "approved"));
  await db.update(providersTable).set({
    documentsComplete: allApproved,
    updatedAt: new Date(),
  }).where(eq(providersTable.id, providerId));
}

export default router;
