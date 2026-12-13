import type { QueryClient } from "@tanstack/react-query";
import { invalidateEngagements } from "@/features/contracts/api";
import type {
  AppNotification,
  NotificationPage,
} from "@/features/notifications/types";
import { queryKeys } from "@/lib/query-keys";
import type { RealtimeEvent } from "@/lib/socket";

export const REALTIME_DEBOUNCE_MS = 300;
/** Safety-net polling while the socket is connected (pushes do the real work). */
export const CONNECTED_POLL_MS = 60_000;

/** Slow fallback while the socket is up, the normal interval while it is down. */
export function pollInterval(connected: boolean, normalMs: number) {
  return connected ? CONNECTED_POLL_MS : normalMs;
}

function str(value: unknown) {
  return typeof value === "string" && value ? value : undefined;
}

/** Shows a pushed notification straight away; a refetch then reconciles. */
function applyNotification(client: QueryClient, item: AppNotification) {
  let known = false;
  client.setQueryData<NotificationPage>(queryKeys.notifications, (old) => {
    if (!old) return old;
    if (old.data.some((entry) => entry._id === item._id)) {
      known = true;
      return old;
    }
    return {
      data: [item, ...old.data].slice(0, old.meta.limit),
      meta: {
        ...old.meta,
        total: old.meta.total + 1,
        unread: old.meta.unread + (item.readAt ? 0 : 1),
      },
    };
  });
  if (!known && !item.readAt) {
    client.setQueryData<number>(queryKeys.notificationsUnread, (old) =>
      typeof old === "number" ? old + 1 : old,
    );
  }
}

/**
 * Turns socket signals into query invalidations. Bursts are coalesced: each
 * distinct invalidation runs once per `delayMs` window.
 */
export function createRealtimeSync(
  client: QueryClient,
  delayMs = REALTIME_DEBOUNCE_MS,
) {
  const pending = new Map<string, () => void>();
  let timer: ReturnType<typeof setTimeout> | undefined;

  function flush() {
    timer = undefined;
    const tasks = [...pending.values()];
    pending.clear();
    for (const task of tasks) task();
  }

  function queue(key: string, task: () => void) {
    pending.set(key, task);
    if (!timer) timer = setTimeout(flush, delayMs);
  }

  const invalidate = (queryKey: readonly unknown[]) => () => {
    void client.invalidateQueries({ queryKey });
  };

  function handle(event: RealtimeEvent) {
    switch (event.name) {
      case "notification": {
        applyNotification(client, event.payload as AppNotification);
        queue("notifications", invalidate(queryKeys.notificationsAll));
        break;
      }
      case "message": {
        const id = str(event.payload.engagementId);
        if (id) queue(`thread:${id}`, invalidate(queryKeys.thread(id)));
        // The inbox key also prefixes the unread-threads query.
        queue("inbox", invalidate(queryKeys.inbox));
        queue("overview", invalidate(queryKeys.overview));
        break;
      }
      case "support": {
        queue("support", invalidate(queryKeys.supportThread));
        queue("inbox", invalidate(queryKeys.inbox));
        break;
      }
      case "engagement": {
        const id = str(event.payload.engagementId);
        // Covers contracts, payments, project panels (all read `engagements`).
        queue(`engagement:${id ?? ""}`, () =>
          invalidateEngagements(client, id),
        );
        break;
      }
    }
  }

  return {
    handle,
    dispose() {
      if (timer) clearTimeout(timer);
      timer = undefined;
      pending.clear();
    },
  };
}
