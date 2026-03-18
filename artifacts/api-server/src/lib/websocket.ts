import { WebSocketServer, WebSocket } from "ws";
import { IncomingMessage } from "http";
import { Server } from "http";
import jwt from "jsonwebtoken";
import { handleDispatchResponse } from "./dispatch/dispatcher";
import { updateProviderLocation } from "./dispatch/locationCache";
import { JWT_SECRET } from "./auth";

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
      const decoded = jwt.verify(token, JWT_SECRET) as { userId?: string; role?: string; sub?: string };
      userId = decoded.userId ?? decoded.sub ?? "";
      role = decoded.role;
      if (!userId) throw new Error("No userId in token");
    } catch {
      ws.close(4001, "Invalid token");
      return;
    }

    const clientKey = `${userId}:${missionId || ""}`;
    clients.set(clientKey, { ws, userId, role, missionId });

    ws.on("message", (data) => {
      try {
        const msg = JSON.parse(data.toString());

        switch (msg.type) {
          case "ping":
            ws.send(JSON.stringify({ type: "pong" }));
            break;

          case "dispatch_accept":
            if (msg.requestId) {
              handleDispatchResponse(msg.requestId, true);
            }
            break;

          case "dispatch_reject":
            if (msg.requestId) {
              handleDispatchResponse(msg.requestId, false);
            }
            break;

          case "provider_location":
            if (msg.lat != null && msg.lng != null) {
              updateProviderLocation(userId, msg.lat, msg.lng);
            }
            break;
        }
      } catch {}
    });

    ws.on("close", () => {
      clients.delete(clientKey);
    });

    ws.send(JSON.stringify({ type: "connected", userId, role, missionId }));
  });

  return wss;
}

export function broadcastToMission(missionId: string, payload: object) {
  const message = JSON.stringify(payload);
  for (const [, client] of clients) {
    if (client.missionId === missionId && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(message);
    }
  }
}

export function sendToUser(userId: string, payload: object) {
  const message = JSON.stringify(payload);
  for (const [, client] of clients) {
    if (client.userId === userId && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(message);
    }
  }
}

export function broadcastToRole(role: string, payload: object) {
  const message = JSON.stringify(payload);
  for (const [, client] of clients) {
    if (client.role === role && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(message);
    }
  }
}
