"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { getData, getErrorStatus, sendData } from "@/lib/http";
import { queryKeys } from "@/lib/query-keys";
import type { Engagement, Id } from "@/types/domain";

/** `GET /engagement`: plain array (newest first, max 100, no meta). */
export function fetchEngagements() {
  return getData<Engagement[]>("/engagement").then((list) => list ?? []);
}

export function fetchEngagement(id: Id) {
  return getData<Engagement>(`/engagement/${encodeURIComponent(id)}`);
}

export function useEngagements(
  options: {
    /** A fixed interval, or one computed from the latest list (polling). */
    refetchInterval?:
      | number
      | false
      | ((data: Engagement[] | undefined) => number | false);
  } = {},
) {
  const { refetchInterval } = options;
  return useQuery({
    queryKey: queryKeys.engagements,
    queryFn: fetchEngagements,
    refetchInterval:
      typeof refetchInterval === "function"
        ? (query) => refetchInterval(query.state.data)
        : refetchInterval,
  });
}

export function useEngagement(id: Id) {
  return useQuery({
    queryKey: queryKeys.engagement(id),
    queryFn: () => fetchEngagement(id),
    enabled: Boolean(id),
    retry: (count, error) => {
      const status = getErrorStatus(error);
      if (status && status >= 400 && status < 500) return false;
      return count < 2;
    },
  });
}

export function invalidateEngagements(client: QueryClient, id?: Id) {
  void client.invalidateQueries({ queryKey: queryKeys.engagements });
  if (id) void client.invalidateQueries({ queryKey: queryKeys.engagement(id) });
  void client.invalidateQueries({ queryKey: queryKeys.overview });
}

export type SignInput = { id: Id; signature: string };

export function useSignEngagement() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, signature }: SignInput) =>
      sendData<Engagement>("post", `/engagement/${encodeURIComponent(id)}/sign`, {
        signature,
        accepted: true,
      }),
    onSettled: (_data, _error, { id }) => invalidateEngagements(client, id),
  });
}

export function useDeclineEngagement() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: Id; reason?: string }) =>
      sendData<Engagement>(
        "post",
        `/engagement/${encodeURIComponent(id)}/decline`,
        reason ? { reason } : {},
      ),
    onSettled: (_data, _error, { id }) => invalidateEngagements(client, id),
  });
}

export function useCompleteEngagement() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: Id) =>
      sendData<Engagement>("patch", `/engagement/${encodeURIComponent(id)}/complete`),
    onSettled: (_data, _error, id) => invalidateEngagements(client, id),
  });
}
