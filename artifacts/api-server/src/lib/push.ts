import Expo, { ExpoPushMessage, ExpoPushTicket } from "expo-server-sdk";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq, inArray } from "drizzle-orm";
import { logger } from "./logger";

const expo = new Expo({
  accessToken: process.env["EXPO_ACCESS_TOKEN"],
  useFcmV1: true,
});

export async function sendPushToUser(
  userId: string,
  notification: { title: string; body: string; data?: Record<string, unknown> },
): Promise<void> {
  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, userId),
  });
  if (!user?.expoPushToken) return;
  await sendPushToTokens([user.expoPushToken], notification);
}

export async function sendPushToUsers(
  userIds: string[],
  notification: { title: string; body: string; data?: Record<string, unknown> },
): Promise<void> {
  if (userIds.length === 0) return;
  const users = await db
    .select({ expoPushToken: usersTable.expoPushToken })
    .from(usersTable)
    .where(inArray(usersTable.id, userIds));
  const tokens = users
    .map((u) => u.expoPushToken)
    .filter((t): t is string => !!t && Expo.isExpoPushToken(t));
  if (tokens.length === 0) return;
  await sendPushToTokens(tokens, notification);
}

export async function sendPushToAdmins(
  notification: { title: string; body: string; data?: Record<string, unknown> },
): Promise<void> {
  const admins = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.role, "admin"));
  await sendPushToUsers(
    admins.map((a) => a.id),
    notification,
  );
}

async function sendPushToTokens(
  tokens: string[],
  notification: { title: string; body: string; data?: Record<string, unknown> },
): Promise<void> {
  const validTokens = tokens.filter((t) => Expo.isExpoPushToken(t));
  if (validTokens.length === 0) return;

  const messages: ExpoPushMessage[] = validTokens.map((token) => ({
    to: token,
    sound: "default" as const,
    title: notification.title,
    body: notification.body,
    data: notification.data ?? {},
  }));

  const chunks = expo.chunkPushNotifications(messages);
  for (const chunk of chunks) {
    try {
      const tickets: ExpoPushTicket[] =
        await expo.sendPushNotificationsAsync(chunk);
      tickets.forEach((ticket) => {
        if (ticket.status === "error") {
          logger.warn("[PUSH] Ticket error", {
            error: ticket.message,
            details: ticket.details,
          });
        }
      });
    } catch (err) {
      logger.error("[PUSH] Failed to send chunk", {
        error: (err as Error).message,
      });
    }
  }
}
