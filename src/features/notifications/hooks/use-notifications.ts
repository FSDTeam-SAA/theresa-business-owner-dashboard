import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRealtimeConnected } from "@/Providers/RealtimeProvider";
import { queryKeys } from "@/lib/query-keys";
import { pollInterval } from "@/lib/realtime-sync";
import {
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../api/notifications.api";

/** Badge count; pushed over the socket, polled every 30 s (60 s when connected) as a fallback. */
export function useUnreadNotifications() {
  const connected = useRealtimeConnected();
  return useQuery({
    queryKey: queryKeys.notificationsUnread,
    queryFn: getUnreadCount,
    refetchInterval: pollInterval(connected, 30_000),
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
