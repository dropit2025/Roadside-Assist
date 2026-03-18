import { redisSet, redisGet, isRedisReady } from "../redis";

interface LocationEntry {
  lat: number;
  lng: number;
  updatedAt: number;
}

const STALE_THRESHOLD_MS = 5 * 60 * 1000;
const REDIS_TTL_SECONDS = 300;

const providerLocationCache = new Map<string, LocationEntry>();
const truckLocationCache = new Map<string, LocationEntry>();

export async function updateProviderLocation(
  providerId: string,
  lat: number,
  lng: number,
): Promise<void> {
  const entry: LocationEntry = { lat, lng, updatedAt: Date.now() };
  providerLocationCache.set(providerId, entry);

  if (isRedisReady()) {
    await redisSet(
      `loc:provider:${providerId}`,
      JSON.stringify(entry),
      REDIS_TTL_SECONDS,
    );
  }
}

export async function getProviderLocation(
  providerId: string,
): Promise<{ lat: number; lng: number } | null> {
  const memEntry = providerLocationCache.get(providerId);
  if (memEntry && Date.now() - memEntry.updatedAt <= STALE_THRESHOLD_MS) {
    return { lat: memEntry.lat, lng: memEntry.lng };
  }

  if (isRedisReady()) {
    const raw = await redisGet(`loc:provider:${providerId}`);
    if (raw) {
      const entry = JSON.parse(raw) as LocationEntry;
      if (Date.now() - entry.updatedAt <= STALE_THRESHOLD_MS) {
        providerLocationCache.set(providerId, entry);
        return { lat: entry.lat, lng: entry.lng };
      }
    }
  }

  providerLocationCache.delete(providerId);
  return null;
}

export async function updateTruckLocation(
  truckId: string,
  lat: number,
  lng: number,
): Promise<void> {
  const entry: LocationEntry = { lat, lng, updatedAt: Date.now() };
  truckLocationCache.set(truckId, entry);

  if (isRedisReady()) {
    await redisSet(
      `loc:truck:${truckId}`,
      JSON.stringify(entry),
      REDIS_TTL_SECONDS,
    );
  }
}

export async function getTruckLocation(
  truckId: string,
): Promise<{ lat: number; lng: number } | null> {
  const memEntry = truckLocationCache.get(truckId);
  if (memEntry && Date.now() - memEntry.updatedAt <= STALE_THRESHOLD_MS) {
    return { lat: memEntry.lat, lng: memEntry.lng };
  }

  if (isRedisReady()) {
    const raw = await redisGet(`loc:truck:${truckId}`);
    if (raw) {
      const entry = JSON.parse(raw) as LocationEntry;
      if (Date.now() - entry.updatedAt <= STALE_THRESHOLD_MS) {
        truckLocationCache.set(truckId, entry);
        return { lat: entry.lat, lng: entry.lng };
      }
    }
  }

  truckLocationCache.delete(truckId);
  return null;
}

export function getAllOnlineLocations(): Map<
  string,
  { lat: number; lng: number }
> {
  const result = new Map<string, { lat: number; lng: number }>();
  const now = Date.now();
  for (const [id, entry] of providerLocationCache) {
    if (now - entry.updatedAt <= STALE_THRESHOLD_MS) {
      result.set(id, { lat: entry.lat, lng: entry.lng });
    }
  }
  return result;
}

export function getAllTruckLocations(): Map<
  string,
  { lat: number; lng: number }
> {
  const result = new Map<string, { lat: number; lng: number }>();
  const now = Date.now();
  for (const [id, entry] of truckLocationCache) {
    if (now - entry.updatedAt <= STALE_THRESHOLD_MS) {
      result.set(id, { lat: entry.lat, lng: entry.lng });
    }
  }
  return result;
}
