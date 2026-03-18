import { WebSocketServer, WebSocket } from "ws";
import { IncomingMessage } from "http";
import { Server } from "http";
import jwt from "jsonwebtoken";
import { handleDispatchResponse } from "./dispatch/dispatcher";
import { updateProviderLocation, updateTruckLocation } from "./dispatch/locationCache";
import { JWT_SECRET } from "./auth";
import { logger } from "./logger";
import { db } from "@workspace/db";
import { missionsTable, providersTable, requestsTable } from "@workspace/db/schema";
import { eq, and, inArray } from "drizzle-orm";
import { haversineKm } from "./dispatch/matcher";

interface AuthenticatedClient {
  ws: WebSocket;
  userId: string;
  role?: string;
  missionId?: string;
}

const clients = new Map<string, AuthenticatedClient>();

export function setupWebSocket(server: Server) {
  const wss = new WebSocketServer({ server, path: "/ws" });

  wss.on("connection", (ws: WebSocket, req: IncomingMessage) => {
    const url = new URL(req.url || "", "http://localhost");
    const token = url.searchParams.get("token");
    const missionId = url.searchParams.get("missionId") || undefined;

    if (!token) {
      ws.close(4001, "No token provided");
      return;
    }

    let userId: string;
    let role: string | undefined;
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as {
        userId?: string;
        role?: string;
        sub?: string;
      };
      userId = decoded.userId ?? decoded.sub ?? "";
      role = decoded.role;
      if (!userId) throw new Error("No userId in token");
    } catch {
      logger.warn("[WS] Invalid token on connection", {
        ip: req.socket.remoteAddress,
      });
      ws.close(4001, "Invalid token");
      return;
    }

    const clientKey = `${userId}:${missionId || ""}`;
    clients.set(clientKey, { ws, userId, role, missionId });

    logger.info("[WS] Client connected", {
      userId,
      role,
      missionId: missionId ?? null,
      totalClients: clients.size,
    });

    ws.on("message", (data) => {
      try {
        const msg = JSON.parse(data.toString());

        switch (msg.type) {
          case "ping":
            ws.send(JSON.stringify({ type: "pong" }));
            break;

          case "dispatch_accept":
            if (msg.requestId) {
              logger.info("[WS] Dispatch accept", {
                userId,
                requestId: msg.requestId,
              });
              handleDispatchResponse(msg.requestId, true);
            }
            break;

          case "dispatch_reject":
            if (msg.requestId) {
              logger.info("[WS] Dispatch reject", {
                userId,
                requestId: msg.requestId,
              });
              handleDispatchResponse(msg.requestId, false);
            }
            break;

          case "provider_location":
            if (msg.lat != null && msg.lng != null) {
              updateProviderLocation(userId, msg.lat, msg.lng).catch(
                (err: Error) =>
                  logger.error("[WS] Failed to update provider location", {
                    error: err.message,
                  }),
              );
              broadcastProviderETA(userId, msg.lat, msg.lng).catch(() => {});
            }
            break;

          case "truck_location":
            if (msg.truckId && msg.lat != null && msg.lng != null) {
              updateTruckLocation(msg.truckId, msg.lat, msg.lng).catch(
                (err: Error) =>
                  logger.error("[WS] Failed to update truck location", {
                    error: err.message,
                  }),
              );
            }
            break;

          default:
            break;
        }
      } catch (err) {
        logger.warn("[WS] Failed to parse message", {
          userId,
          error: (err as Error).message,
        });
      }
    });

    ws.on("close", (code, reason) => {
      clients.delete(clientKey);
      logger.info("[WS] Client disconnected", {
        userId,
        role,
        code,
        reason: reason.toString(),
        totalClients: clients.size,
      });
    });

    ws.on("error", (err) => {
      logger.error("[WS] Client error", { userId, error: err.message });
    });

    ws.send(JSON.stringify({ type: "connected", userId, role, missionId }));
  });

  logger.info("[WS] WebSocket server initialized");
  return wss;
}

export function broadcastToMission(missionId: string, payload: object) {
  const message = JSON.stringify(payload);
  let sent = 0;
  for (const [, client] of clients) {
    if (
      client.missionId === missionId &&
      client.ws.readyState === WebSocket.OPEN
    ) {
      client.ws.send(message);
      sent++;
    }
  }
  return sent;
}

export function sendToUser(userId: string, payload: object) {
  const message = JSON.stringify(payload);
  let sent = 0;
  for (const [, client] of clients) {
    if (client.userId === userId && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(message);
      sent++;
    }
  }
  return sent;
}

export function broadcastToRole(role: string, payload: object) {
  const message = JSON.stringify(payload);
  let sent = 0;
  for (const [, client] of clients) {
    if (client.role === role && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(message);
      sent++;
    }
  }
  return sent;
}

export function getConnectedClientsCount(): number {
  return clients.size;
}

async function broadcastProviderETA(
  providerUserId: string,
  providerLat: number,
  providerLng: number,
): Promise<void> {
  try {
    const provider = await db.query.providersTable.findFirst({
      where: eq(providersTable.userId, providerUserId),
    });
    if (!provider) return;

    const activeMissions = await db
      .select()
      .from(missionsTable)
      .where(
        and(
          eq(missionsTable.providerId, provider.id),
          inArray(missionsTable.status, ["accepted", "en_route", "on_site", "in_progress"]),
        ),
      );

    for (const mission of activeMissions) {
      const request = await db.query.requestsTable.findFirst({
        where: eq(requestsTable.id, mission.requestId),
      });
      if (!request) continue;

      const distanceKm = haversineKm(providerLat, providerLng, request.lat, request.lng);
      const avgSpeedKmh = 40;
      const etaMinutes = Math.max(1, Math.round((distanceKm / avgSpeedKmh) * 60));

      broadcastToMission(mission.id, {
        type: "provider_location_update",
        missionId: mission.id,
        lat: providerLat,
        lng: providerLng,
        distanceKm: Math.round(distanceKm * 10) / 10,
        etaMinutes,
      });

      sendToUser(mission.clientId, {
        type: "provider_eta_update",
        missionId: mission.id,
        lat: providerLat,
        lng: providerLng,
        distanceKm: Math.round(distanceKm * 10) / 10,
        etaMinutes,
      });
    }
  } catch (err) {
    logger.error("[WS] broadcastProviderETA error", {
      error: (err as Error).message,
    });
  }
}
