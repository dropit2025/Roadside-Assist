import { db } from "@workspace/db";
import { requestsTable, missionsTable, providersTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { findRankedProviders, calcClientPriceTTC } from "./matcher";
import { sendToUser } from "../websocket";
import { generateId } from "../id";
import { createNotification } from "../notify";

const ACCEPT_TIMEOUT_MS = 10_000;
const MAX_ATTEMPTS = 5;

const pendingDispatch = new Map<string, {
  resolve: (accepted: boolean) => void;
  timer: NodeJS.Timeout;
}>();

export function handleDispatchResponse(
  requestId: string,
  accepted: boolean,
) {
  const entry = pendingDispatch.get(requestId);
  if (entry) {
    clearTimeout(entry.timer);
    pendingDispatch.delete(requestId);
    entry.resolve(accepted);
  }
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

    sendToUser(best.userId, {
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
    });

    const accepted = await new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => {
        pendingDispatch.delete(requestId);
        resolve(false);
      }, ACCEPT_TIMEOUT_MS);

      pendingDispatch.set(requestId, { resolve, timer });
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

      sendToUser(best.userId, {
        type: "mission_created",
        missionId: mission!.id,
        requestId,
        priceHT,
        priceTTC,
      });

      sendToUser(request.clientId, {
        type: "mission_created",
        missionId: mission!.id,
        providerId: best.providerId,
        distanceKm: Math.round(best.distanceKm * 10) / 10,
        estimatedArrivalMinutes: best.estimatedArrivalMinutes,
        priceTTC,
      });

      await createNotification({ userId: request.clientId, type: "mission_assigned", title: "Dépanneur en route !", body: "Un dépanneur a accepté votre demande et arrive.", data: { missionId: mission!.id } });
      await createNotification({ userId: best.userId, type: "mission_assigned", title: "Nouvelle mission", body: "Vous avez accepté une mission d'assistance.", data: { missionId: mission!.id } });

      return;
    } else {
      excludedIds.push(best.providerId);
      sendToUser(best.userId, { type: "dispatch_timeout", requestId });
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
    await createNotification(req.clientId, "no_providers", "Aucun dépanneur disponible", "Nous n'avons trouvé aucun prestataire dans votre zone. Réessayez dans quelques minutes.", requestId);
  }
}
