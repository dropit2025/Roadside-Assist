interface LocationEntry {
  lat: number;
  lng: number;
  updatedAt: number;
}

const locationCache = new Map<string, LocationEntry>();

const STALE_THRESHOLD_MS = 5 * 60 * 1000;

export function updateProviderLocation(providerId: string, lat: number, lng: number): void {
  locationCache.set(providerId, { lat, lng, updatedAt: Date.now() });
}

export function getProviderLocation(providerId: string): { lat: number; lng: number } | null {
  const entry = locationCache.get(providerId);
  if (!entry) return null;
  if (Date.now() - entry.updatedAt > STALE_THRESHOLD_MS) {
    locationCache.delete(providerId);
    return null;
  }
  return { lat: entry.lat, lng: entry.lng };
}

export function getAllOnlineLocations(): Map<string, { lat: number; lng: number }> {
  const result = new Map<string, { lat: number; lng: number }>();
  const now = Date.now();
  for (const [id, entry] of locationCache) {
    if (now - entry.updatedAt <= STALE_THRESHOLD_MS) {
      result.set(id, { lat: entry.lat, lng: entry.lng });
    }
  }
  return result;
}
