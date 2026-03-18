import { Request, Response, NextFunction } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import jwt from "jsonwebtoken";
import { logSecurityEvent } from "./logger";

function getJwtSecret(): string {
  const secret = process.env["SESSION_SECRET"];
  if (!secret) {
    throw new Error(
      "FATAL: SESSION_SECRET environment variable is not set. " +
        "The application cannot start without it. " +
        "Set SESSION_SECRET to a random string of at least 32 characters.",
    );
  }
  return secret;
}

export const JWT_SECRET = getJwtSecret();

export function signToken(userId: string, role: string): string {
  return jwt.sign({ userId, role, sub: userId }, JWT_SECRET, {
    expiresIn: "30d",
  });
}

export function verifyToken(token: string): {
  userId: string;
  role: string;
  sub: string;
} {
  return jwt.verify(token, JWT_SECRET) as {
    userId: string;
    role: string;
    sub: string;
  };
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const token = authHeader.slice(7);
  try {
    const payload = verifyToken(token);
    const user = await db.query.usersTable.findFirst({
      where: eq(usersTable.id, payload.userId ?? payload.sub),
    });
    if (!user) {
      logSecurityEvent("AUTH_USER_NOT_FOUND", {
        userId: payload.userId,
        ip: req.ip,
        path: req.path,
      });
      res.status(401).json({ error: "User not found" });
      return;
    }
    (req as any).user = user;
    next();
  } catch {
    logSecurityEvent("AUTH_INVALID_TOKEN", {
      ip: req.ip,
      path: req.path,
      userAgent: req.headers["user-agent"],
    });
    res.status(401).json({ error: "Invalid token" });
  }
}

export function requireRole(...roles: string[]) {
  return async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const user = (req as any).user;
    if (!user || !roles.includes(user.role)) {
      logSecurityEvent("AUTH_FORBIDDEN", {
        userId: user?.id,
        role: user?.role,
        requiredRoles: roles,
        path: req.path,
        ip: req.ip,
      });
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    next();
  };
}
