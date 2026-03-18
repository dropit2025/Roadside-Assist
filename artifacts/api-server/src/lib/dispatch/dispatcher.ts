import { db } from "@workspace/db";
import { requestsTable, missionsTable, providersTable, driversTable, towTrucksTable, usersTable } from "@workspace/db/schema";
import { eq, sql, and } from "drizzle-orm";
import { findRankedProviders, calcClientPriceTTC } from "./matcher";
import { sendToUser } from "../websocket";
import { generateId } from "../id";
import { createNotification } from "../notify";
import { getTruckLocation, getProviderLocation } from "./locationCache";

const ACCEPT_TIMEOUT_MS = 15_000;
const MAX_ATTEMPTS = 5;

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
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

const pendingDispatch = new Map<string, {
  resolve: (accepted: boolean) => void;
  timer: NodeJS.Timeout;
  notifiedUserIds: string[];
}>();

export function handleDispatchResponse(requestId: string, accepted: boolean): void {
  const entry = pendingDispatch.get(requestId);
  if (entry) {
    clearTimeout(entry.timer);
    pendingDispatch.delete(requestId);
    entry.resolve(accepted);
  }
}

async function getPatrollingDriversForProvider(
  providerId: string,
  requestLat: number,
  requestLng: number,
  alertRadius: number,
): Promise<Array<{ driverId: string; userId: string; truckId: string; distanceKm: number }>> {
  const drivers = await db
    .select({ driver: driversTable, truck: towTrucksTable, user: usersTable })
    .from(driversTable)
    .leftJoin(towTrucksTable, eq(driversTable.truckId, towTrucksTable.id))
    .leftJoin(usersTable, eq(driversTable.userId, usersTable.id))
    .where(and(eq(driversTable.providerId, providerId), eq(driversTable.isOnDuty, true)));

  const results = [];
  for (const { driver, truck, user } of drivers) {
    if (!truck || !user) continue;
    const cached = getTruckLocation(truck.id);
    const lat = cached?.lat ?? truck.lat;
    const lng = cached?.lng ?? truck.lng;
    if (lat == null || lng == null) continue;
    const distanceKm = haversineKm(requestLat, requestLng, lat, lng);
    if (distanceKm <= alertRadius) {
      results.push({ driverId: driver.id, userId: user.id, truckId: truck.id, distanceKm });
    }
  }
  return results;
}

export async function dispatchRequest(requestId: string): Promise<void> {
  const request = await db.query.requestsTable.findFirst({
    where: eq(requestsTable.id, requestId),
    with: { client: true } as any,
  });

  if (!request) return;

  const excludedIds: string[] = [];

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const ranked = await findRankedProviders(
      request.lat,
      request.lng,
      request.breakdownType,
      excludedIds,
    );

    if (ranked.length === 0) break;

    const best = ranked[0]!;

    const provider = await db.query.providersTable.findFirst({ where: eq(providersTable.id, best.providerId) });
    const alertRadius = provider?.alertRadius ?? 15;

    await db
      .update(requestsTable)
      .set({
        status: "dispatching",
        dispatchedProviderId: best.providerId,
        dispatchAttempts: attempt + 1,
        updatedAt: new Date(),
      })
      .where(eq(requestsTable.id, requestId));

    await db
      .update(providersTable)
      .set({ totalReceived: sql`total_received + 1`, updatedAt: new Date() })
      .where(eq(providersTable.id, best.providerId));

    const dispatchPayload = {
      type: "dispatch_request",
      requestId,
      request: {
        breakdownType: request.breakdownType,
        description: request.description,
        address: request.address,
        lat: request.lat,
        lng: request.lng,
      },
      priceHT: best.priceHT,
      priceTTC: calcClientPriceTTC(best.priceHT),
      distanceKm: Math.round(best.distanceKm * 10) / 10,
      estimatedArrivalMinutes: best.estimatedArrivalMinutes,
      timeoutSeconds: ACCEPT_TIMEOUT_MS / 1000,
    };

    const notifiedUserIds: string[] = [best.userId];
    sendToUser(best.userId, dispatchPayload);

    const patrollingDrivers = await getPatrollingDriversForProvider(
      best.providerId,
      request.lat,
      request.lng,
      alertRadius,
    );

    for (const pd of patrollingDrivers) {
      if (!notifiedUserIds.includes(pd.userId)) {
        notifiedUserIds.push(pd.userId);
        sendToUser(pd.userId, {
          ...dispatchPayload,
          distanceKm: Math.round(pd.distanceKm * 10) / 10,
        });
      }
    }

    const accepted = await new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => {
        pendingDispatch.delete(requestId);
        resolve(false);
      }, ACCEPT_TIMEOUT_MS);

      pendingDispatch.set(requestId, { resolve, timer, notifiedUserIds });
    });

    if (accepted) {
      const priceHT = best.priceHT;
      const priceTTC = calcClientPriceTTC(priceHT);

      const [mission] = await db
        .insert(missionsTable)
        .values({
          id: generateId(),
          requestId,
          clientId: request.clientId,
          providerId: best.providerId,
          status: "awaiting_provider_acceptance",
          priceHT: String(priceHT),
          priceTTC: String(priceTTC),
        })
        .returning();

      await db
        .update(requestsTable)
        .set({ status: "offer_selected", updatedAt: new Date() })
        .where(eq(requestsTable.id, requestId));

      await db
        .update(providersTable)
        .set({
          totalAccepted: sql`total_accepted + 1`,
          acceptanceRate: sql`CAST(total_accepted + 1 AS real) / CAST(total_received AS real)`,
          updatedAt: new Date(),
        })
        .where(eq(providersTable.id, best.providerId));

      for (const uid of notifiedUserIds) {
        sendToUser(uid, {
          type: "dispatch_accepted",
          requestId,
          missionId: mission!.id,
          priceHT,
          priceTTC,
        });
      }

      sendToUser(request.clientId, {
        type: "mission_created",
        missionId: mission!.id,
        providerId: best.providerId,
        distanceKm: Math.round(best.distanceKm * 10) / 10,
        estimatedArrivalMinutes: best.estimatedArrivalMinutes,
        priceTTC,
      });

      await createNotification({ userId: request.clientId, type: "mission_assigned", title: "Dépanneur en route !", body: "Un dépanneur a accepté votre demande et arrive.", data: { missionId: mission!.id } });
      for (const uid of notifiedUserIds) {
        await createNotification({ userId: uid, type: "mission_assigned", title: "Mission acceptée", body: "Une mission de dépannage a été acceptée.", data: { missionId: mission!.id } });
      }

      return;
    } else {
      excludedIds.push(best.providerId);
      for (const uid of notifiedUserIds) {
        sendToUser(uid, { type: "dispatch_timeout", requestId });
      }
    }
  }

  await db
    .update(requestsTable)
    .set({ status: "no_providers_found", updatedAt: new Date() })
    .where(eq(requestsTable.id, requestId));

  const req = await db.query.requestsTable.findFirst({ where: eq(requestsTable.id, requestId) });
  if (req) {
    sendToUser(req.clientId, {
      type: "dispatch_no_providers",
      requestId,
      message: "Aucun dépanneur disponible dans votre zone pour le moment.",
    });
    await createNotification({ userId: req.clientId, type: "no_providers", title: "Aucun dépanneur disponible", body: "Nous n'avons trouvé aucun prestataire dans votre zone. Réessayez dans quelques minutes.", data: { requestId } });
  }
}
