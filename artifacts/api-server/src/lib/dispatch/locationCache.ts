interface LocationEntry {
  lat: number;
  lng: number;
  updatedAt: number;
}

const providerLocationCache = new Map<string, LocationEntry>();
const truckLocationCache = new Map<string, LocationEntry>();

const STALE_THRESHOLD_MS = 5 * 60 * 1000;

export function updateProviderLocation(providerId: string, lat: number, lng: number): void {
  providerLocationCache.set(providerId, { lat, lng, updatedAt: Date.now() });
}

export function getProviderLocation(providerId: string): { lat: number; lng: number } | null {
  const entry = providerLocationCache.get(providerId);
  if (!entry) return null;
  if (Date.now() - entry.updatedAt > STALE_THRESHOLD_MS) {
    providerLocationCache.delete(providerId);
    return null;
  }
  return { lat: entry.lat, lng: entry.lng };
}

export function updateTruckLocation(truckId: string, lat: number, lng: number): void {
  truckLocationCache.set(truckId, { lat, lng, updatedAt: Date.now() });
}

export function getTruckLocation(truckId: string): { lat: number; lng: number } | null {
  const entry = truckLocationCache.get(truckId);
  if (!entry) return null;
  if (Date.now() - entry.updatedAt > STALE_THRESHOLD_MS) {
    truckLocationCache.delete(truckId);
    return null;
  }
  return { lat: entry.lat, lng: entry.lng };
}

export function getAllOnlineLocations(): Map<string, { lat: number; lng: number }> {
  const result = new Map<string, { lat: number; lng: number }>();
  const now = Date.now();
  for (const [id, entry] of providerLocationCache) {
    if (now - entry.updatedAt <= STALE_THRESHOLD_MS) {
      result.set(id, { lat: entry.lat, lng: entry.lng });
    }
  }
  return result;
}

export function getAllTruckLocations(): Map<string, { lat: number; lng: number }> {
  const result = new Map<string, { lat: number; lng: number }>();
  const now = Date.now();
  for (const [id, entry] of truckLocationCache) {
    if (now - entry.updatedAt <= STALE_THRESHOLD_MS) {
      result.set(id, { lat: entry.lat, lng: entry.lng });
    }
  }
  return result;
}
