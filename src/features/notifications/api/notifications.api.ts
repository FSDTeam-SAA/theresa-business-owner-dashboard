import { api } from "@/lib/api";
import { getData, sendData, type ApiEnvelope } from "@/lib/http";
import type { AppNotification, NotificationPage } from "../types";

export async function listNotifications(limit = 20): Promise<NotificationPage> {
  const { data } = await api.get<
    ApiEnvelope<AppNotification[], NotificationPage["meta"]>
  >("/notifications", { params: { limit } });
  return {
    data: data.data ?? [],
    meta: data.meta ?? { page: 1, limit, total: 0, unread: 0 },
  };
}

export async function getUnreadCount() {
  return (await getData<{ unreadCount: number }>("/notifications/unread-count"))
    .unreadCount;
}

export const markNotificationRead = (id: string) =>
  sendData<{ markedRead: number }>("patch", `/notifications/${id}/read`);

export const markAllNotificationsRead = () =>
  sendData<{ markedRead: number }>("patch", "/notifications/read-all");
