import Redis from "ioredis";
import { logger } from "./logger";

let redisClient: Redis | null = null;
let isRedisAvailable = false;

const IS_PROD = process.env["NODE_ENV"] === "production";

export function getRedis(): Redis | null {
  return isRedisAvailable ? redisClient : null;
}

export function isRedisReady(): boolean {
  return isRedisAvailable;
}

export async function initRedis(): Promise<void> {
  const url = process.env["REDIS_URL"];

  if (!url) {
    if (IS_PROD) {
      logger.error(
        "FATAL: REDIS_URL is required in production. " +
          "Every dispatch runs in-memory without Redis — missions WILL be lost on restart. " +
          "Set REDIS_URL to a valid Redis connection string.",
      );
      process.exit(1);
    }

    logger.warn(
      "[REDIS] REDIS_URL not set — running in single-node in-memory mode (dev only). " +
        "Set REDIS_URL for production use.",
    );
    return;
  }

  try {
    redisClient = new Redis(url, {
      maxRetriesPerRequest: 3,
      lazyConnect: true,
      connectTimeout: 5000,
      retryStrategy: (times: number) => {
        if (IS_PROD && times > 5) {
          logger.error("[REDIS] Cannot reconnect after 5 attempts — stopping retries");
          return null;
        }
        return Math.min(times * 500, 5000);
      },
    });

    await redisClient.connect();
    await redisClient.ping();

    isRedisAvailable = true;
    logger.info("[REDIS] Connected successfully");

    redisClient.on("error", (err: Error) => {
      logger.error("[REDIS] Connection error", { error: err.message });
      if (IS_PROD) {
        isRedisAvailable = false;
      }
    });

    redisClient.on("reconnecting", () => {
      logger.warn("[REDIS] Reconnecting...");
    });

    redisClient.on("ready", () => {
      if (!isRedisAvailable) {
        isRedisAvailable = true;
        logger.info("[REDIS] Reconnected and ready");
      }
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);

    if (IS_PROD) {
      logger.error(
        `FATAL: Redis connection failed in production (${message}). ` +
          "Cannot start without Redis — missions would be lost. " +
          "Fix REDIS_URL or ensure Redis is reachable.",
      );
      process.exit(1);
    }

    logger.warn(
      `[REDIS] Failed to connect (${message}) — falling back to in-memory mode (dev only).`,
    );
    redisClient = null;
    isRedisAvailable = false;
  }
}

export async function redisSet(
  key: string,
  value: string,
  ttlSeconds?: number,
): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  if (ttlSeconds) {
    await redis.set(key, value, "EX", ttlSeconds);
  } else {
    await redis.set(key, value);
  }
}

export async function redisGet(key: string): Promise<string | null> {
  const redis = getRedis();
  if (!redis) return null;
  return redis.get(key);
}

export async function redisDel(key: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  await redis.del(key);
}

export async function redisPublish(channel: string, message: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  await redis.publish(channel, message);
}

export async function redisSetNX(
  key: string,
  value: string,
  ttlSeconds: number,
): Promise<boolean> {
  const redis = getRedis();
  if (!redis) return true;
  const result = await redis.set(key, value, "EX", ttlSeconds, "NX");
  return result === "OK";
}
