import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { usersTable, providersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { generateId } from "../lib/id";
import { signToken, requireAuth } from "../lib/auth";
import { authRateLimiter } from "../middleware/rateLimiter";
import { logSecurityEvent, logger } from "../lib/logger";

const router = Router();

router.post("/register", authRateLimiter, async (req, res) => {
  try {
    const { email, password, fullName, phone, role, companyName, address } = req.body;
    if (!email || !password || !fullName || !role) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: "Password must be at least 8 characters" });
      return;
    }
    if (!["client", "provider"].includes(role)) {
      res.status(400).json({ error: "Invalid role" });
      return;
    }
    const existing = await db.query.usersTable.findFirst({
      where: eq(usersTable.email, email.toLowerCase().trim()),
    });
    if (existing) {
      res.status(400).json({ error: "Email already in use" });
      return;
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const id = generateId();
    await db.insert(usersTable).values({
      id,
      email: email.toLowerCase().trim(),
      passwordHash,
      fullName: fullName.trim(),
      phone: phone ?? null,
      role,
    });
    const user = await db.query.usersTable.findFirst({
      where: eq(usersTable.id, id),
    });
    if (role === "provider") {
      await db.insert(providersTable).values({
        id: generateId(),
        userId: id,
        companyName: (companyName ?? fullName).trim(),
        phone: phone ?? "À compléter",
        address: address ?? "À compléter",
        status: "pending",
        isOnline: false,
      });
    }

    logger.info("[AUTH] New user registered", { userId: id, role });
    res.status(201).json({ user: sanitizeUser(user!), token: signToken(id, role) });
  } catch (err) {
    logger.error("[AUTH] Register error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/login", authRateLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: "Missing email or password" });
      return;
    }
    const user = await db.query.usersTable.findFirst({
      where: eq(usersTable.email, email.toLowerCase().trim()),
    });
    if (!user) {
      logSecurityEvent("AUTH_LOGIN_FAILED_NO_USER", {
        email: email.toLowerCase(),
        ip: req.ip,
      });
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      logSecurityEvent("AUTH_LOGIN_FAILED_BAD_PASSWORD", {
        userId: user.id,
        email: user.email,
        ip: req.ip,
      });
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    logger.info("[AUTH] User logged in", { userId: user.id, role: user.role });
    res.json({ user: sanitizeUser(user), token: signToken(user.id, user.role) });
  } catch (err) {
    logger.error("[AUTH] Login error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/logout", (_req, res) => {
  res.json({ message: "Logged out" });
});

router.put("/device-token", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const { expoPushToken } = req.body;
    if (!expoPushToken || typeof expoPushToken !== "string") {
      res.status(400).json({ error: "expoPushToken is required" });
      return;
    }
    await db.update(usersTable).set({ expoPushToken, updatedAt: new Date() }).where(eq(usersTable.id, user.id));
    res.json({ message: "Token registered" });
  } catch (err) {
    logger.error("[AUTH] device-token error", { error: (err as Error).message });
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/me", requireAuth, async (req, res) => {
  const user = (req as any).user;
  res.json(sanitizeUser(user));
});

function sanitizeUser(user: any) {
  const { passwordHash, ...rest } = user;
  return rest;
}

export default router;
