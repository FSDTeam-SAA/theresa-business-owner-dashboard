import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../api/notifications.api";

/** Badge count; polled every 30 s while the tab is visible (no websocket yet). */
export function useUnreadNotifications() {
  return useQuery({
    queryKey: queryKeys.notificationsUnread,
    queryFn: getUnreadCount,
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });
}

/** Latest notifications; fetched when the panel opens. */
export function useNotificationList(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.notifications,
    queryFn: () => listNotifications(20),
    enabled,
    staleTime: 0,
  });
}

export function useMarkNotificationRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSettled: () =>
      client.invalidateQueries({ queryKey: queryKeys.notificationsAll }),
  });
}

export function useMarkAllNotificationsRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSettled: () =>
      client.invalidateQueries({ queryKey: queryKeys.notificationsAll }),
  });
}
