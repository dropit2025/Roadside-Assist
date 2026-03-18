import rateLimit from "express-rate-limit";
import { logSecurityEvent } from "../lib/logger";
import type { Request, Response } from "express";

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Trop de tentatives. Réessayez dans 15 minutes." },
  handler: (req: Request, res: Response) => {
    logSecurityEvent("AUTH_RATE_LIMIT_HIT", {
      ip: req.ip,
      path: req.path,
      userAgent: req.headers["user-agent"],
    });
    res.status(429).json({ error: "Trop de tentatives. Réessayez dans 15 minutes." });
  },
});

export const apiRateLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Trop de requêtes. Ralentissez." },
});
