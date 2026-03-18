import { db } from "@workspace/db";
import {
  missionsTable,
  requestsTable,
  providersTable,
  usersTable,
} from "@workspace/db/schema";
import { eq, and, lt, inArray, sql } from "drizzle-orm";
import { logger, logAlert, logCritical } from "./logger";
import { createNotification } from "./notify";
import { sendPushToAdmins, sendPushToUser } from "./push";
import { broadcastToMission } from "./websocket";
import { enqueueDispatch } from "../lib/queue";

const CHECK_INTERVAL_MS = 5 * 60 * 1_000;
const PROVIDER_GHOST_WARN_MS = 30 * 60 * 1_000;
const PROVIDER_GHOST_CANCEL_MS = 60 * 60 * 1_000;
const ACTIVE_STUCK_ALERT_MS = 3 * 60 * 60 * 1_000;

const ACTIVE_STATES = ["accepted", "en_route", "on_site", "in_progress"] as const;
const GHOST_STATES = ["accepted"] as const;

async function getAdminUserIds(): Promise<string[]> {
  const admins = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.role, "admin"));
  return admins.map((a) => a.id);
}

async function checkStaleMissions(): Promise<void> {
  const now = new Date();

  const warnThreshold = new Date(now.getTime() - PROVIDER_GHOST_WARN_MS);
  const cancelThreshold = new Date(now.getTime() - PROVIDER_GHOST_CANCEL_MS);
  const alertThreshold = new Date(now.getTime() - ACTIVE_STUCK_ALERT_MS);

  try {
    const staleMissions = await db
      .select()
      .from(missionsTable)
      .where(
        and(
          inArray(missionsTable.status, [...ACTIVE_STATES]),
          lt(missionsTable.updatedAt, warnThreshold),
        ),
      );

    for (const mission of staleMissions) {
      const staleMs = now.getTime() - new Date(mission.updatedAt).getTime();
      const staleMin = Math.round(staleMs / 60_000);

      if (
        GHOST_STATES.includes(mission.status as (typeof GHOST_STATES)[number]) &&
        staleMs >= PROVIDER_GHOST_CANCEL_MS
      ) {
        logCritical("Ghost provider — auto-annulation mission", {
          missionId: mission.id,
          clientId: mission.clientId,
          providerId: mission.providerId,
          staleMin,
          action: "auto_cancel_and_redispatch",
        });

        await db
          .update(missionsTable)
          .set({ status: "cancelled", updatedAt: new Date() })
          .where(eq(missionsTable.id, mission.id));

        await db
          .update(requestsTable)
          .set({ status: "submitted", updatedAt: new Date() })
          .where(eq(requestsTable.id, mission.requestId));

        await createNotification({
          userId: mission.clientId,
          type: "mission_cancelled",
          title: "Prestataire indisponible",
          body: "Votre prestataire n'a pas pu être joint. Nous recherchons un nouveau prestataire.",
          data: { missionId: mission.id },
        });

        await sendPushToUser(mission.clientId, {
          title: "Prestataire indisponible",
          body: "Recherche d'un nouveau prestataire en cours...",
          data: { missionId: mission.id },
        });

        broadcastToMission(mission.id, {
          type: "mission_status_update",
          missionId: mission.id,
          status: "cancelled",
          reason: "provider_ghost",
        });

        await enqueueDispatch(mission.requestId).catch(() => {
          const { setImmediate: si } = globalThis;
          si(async () => {
            const { dispatchRequest } = await import("./dispatch/dispatcher");
            await dispatchRequest(mission.requestId);
          });
        });

        await sendPushToAdmins({
          title: "⚠️ Mission auto-annulée",
          body: `Prestataire fantôme détecté — mission ${mission.id.slice(0, 8)} relancée`,
          data: { missionId: mission.id, type: "ghost_provider" },
        });

        continue;
      }

      if (
        GHOST_STATES.includes(mission.status as (typeof GHOST_STATES)[number]) &&
        staleMs >= PROVIDER_GHOST_WARN_MS
      ) {
        logAlert("Prestataire inactif depuis 30 min — admin alerté", {
          missionId: mission.id,
          clientId: mission.clientId,
          providerId: mission.providerId,
          staleMin,
          action: "admin_alert_sent",
        });

        await sendPushToAdmins({
          title: "⚠️ Mission en attente",
          body: `Mission ${mission.id.slice(0, 8)} acceptée mais inactive depuis ${staleMin} min`,
          data: { missionId: mission.id, type: "stale_mission" },
        });

        await createNotification({
          userId: mission.clientId,
          type: "mission_delayed",
          title: "Votre prestataire est en retard",
          body: `Votre prestataire n'a pas encore confirmé son départ. Nous surveillons la situation.`,
          data: { missionId: mission.id },
        });

        await sendPushToUser(mission.clientId, {
          title: "Prestataire en retard",
          body: "Nous avons alerté nos équipes et surveillons votre dossier.",
          data: { missionId: mission.id },
        });

        continue;
      }

      if (staleMs >= ACTIVE_STUCK_ALERT_MS) {
        logAlert("Mission longue durée détectée", {
          missionId: mission.id,
          status: mission.status,
          clientId: mission.clientId,
          providerId: mission.providerId,
          staleMin,
          action: "admin_alert_sent",
        });

        await sendPushToAdmins({
          title: "⚠️ Mission longue durée",
          body: `Mission ${mission.id.slice(0, 8)} en statut '${mission.status}' depuis ${staleMin} min`,
          data: { missionId: mission.id, type: "long_running" },
        });
      }
    }
  } catch (err) {
    logger.error("[MONITOR] Error during stale mission check", {
      error: (err as Error).message,
    });
  }
}

let monitorInterval: NodeJS.Timeout | null = null;

export function startMissionMonitor(): void {
  if (monitorInterval) return;

  logger.info("[MONITOR] Mission monitor started", {
    checkIntervalMin: CHECK_INTERVAL_MS / 60_000,
    ghostWarnMin: PROVIDER_GHOST_WARN_MS / 60_000,
    ghostCancelMin: PROVIDER_GHOST_CANCEL_MS / 60_000,
  });

  monitorInterval = setInterval(() => {
    checkStaleMissions().catch((err) =>
      logger.error("[MONITOR] Unhandled error", { error: (err as Error).message }),
    );
  }, CHECK_INTERVAL_MS);

  monitorInterval.unref();

  setTimeout(() => {
    checkStaleMissions().catch(() => {});
  }, 30_000);
}

export function stopMissionMonitor(): void {
  if (monitorInterval) {
    clearInterval(monitorInterval);
    monitorInterval = null;
    logger.info("[MONITOR] Mission monitor stopped");
  }
}
