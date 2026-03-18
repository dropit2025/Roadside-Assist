import { db } from "@workspace/db";
import { providersTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { getProviderLocation } from "./locationCache";

export interface ScoredProvider {
  providerId: string;
  userId: string;
  score: number;
  distanceKm: number;
  priceHT: number;
  estimatedArrivalMinutes: number;
}

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function calcClientPriceTTC(providerPriceHT: number): number {
  return Math.round(providerPriceHT * 1.3 * 1.2 * 100) / 100;
}

export function deriveMarketPriceHT(
  distanceKm: number,
  breakdownType: string,
): number {
  const BASE: Record<string, number> = {
    towing: 90,
    flat_tire: 60,
    battery: 55,
    fuel: 50,
    lockout: 65,
    other: 70,
  };
  const base = BASE[breakdownType] ?? 70;
  const distanceSurcharge = Math.max(0, (distanceKm - 5) * 2);
  return Math.round((base + distanceSurcharge) * 100) / 100;
}

export function scorePriceLevel(
  providerPriceHT: number,
  marketPriceHT: number,
): "good" | "high" | "very_high" {
  const ratio = providerPriceHT / marketPriceHT;
  if (ratio <= 1.05) return "good";
  if (ratio <= 1.25) return "high";
  return "very_high";
}

export async function findRankedProviders(
  requestLat: number,
  requestLng: number,
  breakdownType: string,
  excludeProviderIds: string[] = [],
  maxResults = 10,
  radiusOverrideKm?: number,
): Promise<ScoredProvider[]> {
  const providers = await db
    .select()
    .from(providersTable)
    .where(
      and(
        eq(providersTable.status, "approved"),
        eq(providersTable.isOnline, true),
      ),
    );

  const candidates: ScoredProvider[] = [];

  for (const p of providers) {
    if (excludeProviderIds.includes(p.id)) continue;

    const cached = await getProviderLocation(p.id);
    const lat = cached?.lat ?? p.lat;
    const lng = cached?.lng ?? p.lng;

    if (lat == null || lng == null) continue;

    const distanceKm = haversineKm(requestLat, requestLng, lat, lng);
    const effectiveRadius = radiusOverrideKm ?? (p.serviceRadius ?? 30);
    if (distanceKm > effectiveRadius) continue;

    const marketPriceHT = deriveMarketPriceHT(distanceKm, breakdownType);
    const priceHT = marketPriceHT;
    const rating = p.rating ?? 4.0;
    const acceptanceRate = p.acceptanceRate ?? 1.0;

    const score = distanceKm * -0.5 + rating * 0.3 + acceptanceRate * 0.2;

    const avgSpeedKmh = 40;
    const estimatedArrivalMinutes =
      Math.round((distanceKm / avgSpeedKmh) * 60) + 2;

    candidates.push({
      providerId: p.id,
      userId: p.userId,
      score,
      distanceKm,
      priceHT,
      estimatedArrivalMinutes,
    });
  }

  return candidates.sort((a, b) => b.score - a.score).slice(0, maxResults);
}
