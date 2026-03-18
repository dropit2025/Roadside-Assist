import Redis from "ioredis";
import { logger } from "./logger";

let redisClient: Redis | null = null;
let isRedisAvailable = false;

export function getRedis(): Redis | null {
  return isRedisAvailable ? redisClient : null;
}

export function isRedisReady(): boolean {
  return isRedisAvailable;
}

export async function initRedis(): Promise<void> {
  const url = process.env["REDIS_URL"];
  if (!url) {
    logger.warn(
      "[REDIS] REDIS_URL not set — running in single-node in-memory mode. " +
        "Set REDIS_URL for multi-server support and persistent dispatch queue.",
    );
    return;
  }

  try {
    redisClient = new Redis(url, {
      maxRetriesPerRequest: 3,
      lazyConnect: true,
      connectTimeout: 5000,
    });

    await redisClient.connect();
    await redisClient.ping();

    isRedisAvailable = true;
    logger.info("[REDIS] Connected successfully");

    redisClient.on("error", (err: Error) => {
      logger.error("[REDIS] Connection error", { error: err.message });
    });

    redisClient.on("reconnecting", () => {
      logger.warn("[REDIS] Reconnecting...");
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error(
      `[REDIS] Failed to connect (${message}) — falling back to in-memory mode`,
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
