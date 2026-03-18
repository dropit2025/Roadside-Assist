import winston from "winston";

const { combine, timestamp, printf, colorize, errors } = winston.format;

const logFormat = printf(({ level, message, timestamp, stack, ...meta }) => {
  const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : "";
  return `${timestamp} [${level}] ${stack || message}${metaStr}`;
});

export const logger = winston.createLogger({
  level: process.env["LOG_LEVEL"] ?? "info",
  format: combine(
    errors({ stack: true }),
    timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    logFormat,
  ),
  transports: [
    new winston.transports.Console({
      format: combine(
        colorize(),
        errors({ stack: true }),
        timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
        logFormat,
      ),
    }),
  ],
});

export function logSecurityEvent(
  event: string,
  details: Record<string, unknown>,
): void {
  logger.warn(`[SECURITY] ${event}`, details);
}

export function logDispatch(
  event: string,
  details: Record<string, unknown>,
): void {
  logger.info(`[DISPATCH] ${event}`, details);
}

export function logPayment(
  event: string,
  details: Record<string, unknown>,
): void {
  logger.info(`[PAYMENT] ${event}`, details);
}

export function logAlert(
  event: string,
  details: Record<string, unknown>,
): void {
  logger.warn(`[ALERT] ${event}`, details);
}

export function logCritical(
  event: string,
  details: Record<string, unknown>,
): void {
  logger.error(`[CRITICAL] ${event}`, details);
}

export function printLaunchBanner(): void {
  const stripe = process.env["STRIPE_SECRET_KEY"];
  const redis = process.env["REDIS_URL"];
  const google = process.env["GOOGLE_MAPS_API_KEY"];
  const mode = process.env["NODE_ENV"] ?? "development";

  const ok = (v: boolean) => (v ? "✓" : "✗");
  const stripeMode = stripe
    ? stripe.startsWith("sk_live_") ? "PRODUCTION (live)" : "TEST (test key)"
    : "MOCK (no key)";

  logger.info("═══════════════════════════════════════════════════");
  logger.info(" TOW&GO — LANCEMENT CONTRÔLÉ");
  logger.info(`  Mode:              ${mode.toUpperCase()}`);
  logger.info(`  Stripe:            ${stripeMode}`);
  logger.info(`  Redis / BullMQ:    ${ok(!!redis)} ${redis ? "Connecté" : "Mode in-memory (dev)"}`);
  logger.info(`  Google Maps:       ${ok(!!google)} ${google ? "Configuré" : "Mock (pas de géocodage réel)"}`);
  logger.info(`  Mission Monitor:   ✓ Actif (check toutes les 5 min)`);
  logger.info(`  Rate limiting:     ✓ Auth 10/15min · API 200/min · Payments 10/10min`);
  logger.info("═══════════════════════════════════════════════════");

  if (!stripe) {
    logger.warn("[LAUNCH] ⚠  STRIPE en mode mock — aucun vrai paiement ne sera traité");
  }
  if (!redis) {
    logger.warn("[LAUNCH] ⚠  REDIS absent — missions perdues au redémarrage en production");
  }
  if (mode === "production" && !stripe?.startsWith("sk_live_")) {
    logger.error("[LAUNCH] ✗  Mode PRODUCTION mais clé Stripe non-live — paiements réels impossibles");
  }
}
