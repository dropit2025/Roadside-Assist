import { db } from "@workspace/db";
import { notificationsTable } from "@workspace/db/schema";
import { generateId } from "./id";

export async function createNotification(params: {
  userId: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}) {
  await db.insert(notificationsTable).values({
    id: generateId(),
    userId: params.userId,
    type: params.type,
    title: params.title,
    body: params.body,
    isRead: false,
    data: params.data ?? null,
  });
}
