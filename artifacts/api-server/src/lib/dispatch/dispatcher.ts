import { db } from "@workspace/db";
import {
  requestsTable,
  missionsTable,
  providersTable,
  driversTable,
  towTrucksTable,
  usersTable,
} from "@workspace/db/schema";
import { eq, sql, and } from "drizzle-orm";
import {
  findRankedProviders,
  calcClientPriceTTC,
  haversineKm,
} from "./matcher";
import { sendToUser } from "../websocket";
import { generateId } from "../id";
import { createNotification } from "../notify";
import { sendPushToUser, sendPushToUsers, sendPushToAdmins } from "../push";
import { getTruckLocation, getProviderLocation } from "./locationCache";
import { logDispatch, logger } from "../logger";
import { redisSet, redisGet, redisDel, isRedisReady } from "../redis";

const ACCEPT_TIMEOUT_MS = 15_000;
const MAX_ATTEMPTS = 5;
const ZONE_EXPANSION_KM = [0, 15, 30, 50, 80];

interface PendingEntry {
  resolve: (accepted: boolean) => void;
  timer: NodeJS.Timeout;
  notifiedUserIds: string[];
}

const pendingDispatch = new Map<string, PendingEntry>();

function setPendingDispatch(requestId: string, entry: PendingEntry): void {
  pendingDispatch.set(requestId, entry);
  if (isRedisReady()) {
    redisSet(
      `dispatch:pending:${requestId}`,
      JSON.stringify({ notifiedUserIds: entry.notifiedUserIds, createdAt: Date.now() }),
      60,
    ).catch(() => {});
  }
}

function deletePendingDispatch(requestId: string): void {
  pendingDispatch.delete(requestId);
  if (isRedisReady()) {
    redisDel(`dispatch:pending:${requestId}`).catch(() => {});
  }
}

export function handleDispatchResponse(
  requestId: string,
  accepted: boolean,
): void {
  const entry = pendingDispatch.get(requestId);
  if (entry) {
    clearTimeout(entry.timer);
    deletePendingDispatch(requestId);
    entry.resolve(accepted);
  } else {
    logger.warn("[DISPATCH] Response for unknown/expired request", {
      requestId,
      accepted,
    });
  }
}

async function getPatrollingDriversForProvider(
  providerId: string,
  requestLat: number,
  requestLng: number,
  alertRadius: number,
): Promise<
  Array<{
    driverId: string;
    userId: string;
    truckId: string;
    distanceKm: number;
  }>
> {
  const drivers = await db
    .select({ driver: driversTable, truck: towTrucksTable, user: usersTable })
    .from(driversTable)
    .leftJoin(towTrucksTable, eq(driversTable.truckId, towTrucksTable.id))
    .leftJoin(usersTable, eq(driversTable.userId, usersTable.id))
    .where(
      and(
        eq(driversTable.providerId, providerId),
        eq(driversTable.isOnDuty, true),
      ),
    );

  const results = [];
  for (const { driver, truck, user } of drivers) {
    if (!truck || !user) continue;
    const cached = await getTruckLocation(truck.id);
    const lat = cached?.lat ?? truck.lat;
    const lng = cached?.lng ?? truck.lng;
    if (lat == null || lng == null) continue;
    const distanceKm = haversineKm(requestLat, requestLng, lat, lng);
    if (distanceKm <= alertRadius) {
      results.push({
        driverId: driver.id,
        userId: user.id,
        truckId: truck.id,
        distanceKm,
      });
    }
  }
  return results;
}

export async function dispatchRequest(requestId: string): Promise<void> {
  logDispatch("Starting dispatch", { requestId });

  const request = await db.query.requestsTable.findFirst({
    where: eq(requestsTable.id, requestId),
  });

  if (!request) {
    logger.error("[DISPATCH] Request not found", { requestId });
    return;
  }

  const excludedIds: string[] = [];

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const zoneExpansion = ZONE_EXPANSION_KM[attempt] ?? 80;
    const searchRadius = attempt === 0 ? undefined : (30 + zoneExpansion);

    logDispatch(`Attempt ${attempt + 1}/${MAX_ATTEMPTS}`, {
      requestId,
      excludedCount: excludedIds.length,
      searchRadiusKm: searchRadius ?? "provider_default",
    });

    const ranked = await findRankedProviders(
      request.lat,
      request.lng,
      request.breakdownType,
      excludedIds,
      10,
      searchRadius,
    );

    if (ranked.length === 0) {
      logDispatch("No ranked providers found", { requestId, attempt });
      break;
    }

    const best = ranked[0]!;

    const provider = await db.query.providersTable.findFirst({
      where: eq(providersTable.id, best.providerId),
    });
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
      .set({
        totalReceived: sql`total_received + 1`,
        updatedAt: new Date(),
      })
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
    sendPushToUser(best.userId, {
      title: "🚨 Nouvelle demande de dépannage",
      body: `${request.breakdownType?.replace(/_/g, " ")} — ${request.address ?? "Localisation GPS"}`,
      data: { type: "dispatch_request", requestId },
    }).catch(() => {});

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
        sendPushToUser(pd.userId, {
          title: "🚨 Mission disponible",
          body: `Intervention ${request.breakdownType?.replace(/_/g, " ")} à ${Math.round(pd.distanceKm)} km`,
          data: { type: "dispatch_request", requestId },
        }).catch(() => {});
      }
    }

    sendPushToAdmins({
      title: "📡 Dispatch en cours",
      body: `${request.breakdownType?.replace(/_/g, " ")} — ${notifiedUserIds.length} prestataire(s) notifié(s)`,
      data: { type: "admin_dispatch", requestId },
    }).catch(() => {});

    logDispatch("Notified users — awaiting response", {
      requestId,
      notifiedCount: notifiedUserIds.length,
      patrolDriversCount: patrollingDrivers.length,
      timeoutMs: ACCEPT_TIMEOUT_MS,
    });

    const accepted = await new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => {
        deletePendingDispatch(requestId);
        logDispatch("Dispatch timeout", { requestId, attempt });
        resolve(false);
      }, ACCEPT_TIMEOUT_MS);

      setPendingDispatch(requestId, { resolve, timer, notifiedUserIds });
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

      await createNotification({
        userId: request.clientId,
        type: "mission_assigned",
        title: "Dépanneur en route !",
        body: "Un dépanneur a accepté votre demande et arrive.",
        data: { missionId: mission!.id },
      });
      sendPushToUser(request.clientId, {
        title: "✅ Dépanneur en route !",
        body: "Un dépanneur a accepté votre demande et arrive bientôt.",
        data: { type: "mission_created", missionId: mission!.id },
      }).catch(() => {});

      for (const uid of notifiedUserIds) {
        await createNotification({
          userId: uid,
          type: "mission_assigned",
          title: "Mission acceptée",
          body: "Une mission de dépannage a été acceptée.",
          data: { missionId: mission!.id },
        });
      }
      sendPushToUsers(notifiedUserIds, {
        title: "✅ Mission confirmée",
        body: "La mission a été confirmée. Rendez-vous chez le client.",
        data: { type: "mission_assigned", missionId: mission!.id },
      }).catch(() => {});

      logDispatch("Mission created successfully", {
        requestId,
        missionId: mission!.id,
        providerId: best.providerId,
        priceHT,
        priceTTC,
        attempt: attempt + 1,
      });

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

  const req = await db.query.requestsTable.findFirst({
    where: eq(requestsTable.id, requestId),
  });

  if (req) {
    sendToUser(req.clientId, {
      type: "dispatch_no_providers",
      requestId,
      message: "Aucun dépanneur disponible dans votre zone pour le moment.",
    });
    await createNotification({
      userId: req.clientId,
      type: "no_providers",
      title: "Aucun dépanneur disponible",
      body: "Nous n'avons trouvé aucun prestataire dans votre zone. Réessayez dans quelques minutes.",
      data: { requestId },
    });
  }

  logDispatch("Dispatch exhausted all attempts", {
    requestId,
    attempts: MAX_ATTEMPTS,
  });
}
