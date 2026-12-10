import { QueryClient } from "@tanstack/react-query";
import { getErrorStatus } from "@/lib/http";

/**
 * Shared TanStack Query defaults (identical in every frontend):
 * - 30 s freshness: dashboards don't refetch on every mount.
 * - One retry for network/5xx failures, never for 4xx (a 403/404/409 won't
 *   change by retrying, and retrying a 401 is the API client's job).
 */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          const status = getErrorStatus(error);
          if (status && status >= 400 && status < 500) return false;
          return failureCount < 1;
        },
      },
      mutations: { retry: false },
    },
  });
}
