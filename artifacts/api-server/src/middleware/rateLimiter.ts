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

export const requestRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Trop de demandes de dépannage. Limite : 5 par heure." },
  handler: (req: Request, res: Response) => {
    logSecurityEvent("REQUEST_RATE_LIMIT_HIT", {
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });
    res.status(429).json({ error: "Trop de demandes de dépannage. Limite : 5 par heure." });
  },
});

export const paymentRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Trop de tentatives de paiement. Réessayez dans 10 minutes." },
  handler: (req: Request, res: Response) => {
    logSecurityEvent("PAYMENT_RATE_LIMIT_HIT", {
      ip: req.ip,
      path: req.path,
    });
    res.status(429).json({ error: "Trop de tentatives de paiement. Réessayez dans 10 minutes." });
  },
});
