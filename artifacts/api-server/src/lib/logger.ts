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
