"use client";

import { useCallback, useMemo, useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { api } from "@/lib/api";
import {
  getData,
  getErrorStatus,
  getPage,
  sendData,
  type ApiEnvelope,
  type ListParams,
  type Paginated,
} from "@/lib/http";
import { queryKeys } from "@/lib/query-keys";
import type {
  Bookkeeper,
  BookkeeperMatch,
  Engagement,
  Id,
  InterviewRequest,
  InterviewRequestInput,
  Review,
  ReviewSummary,
} from "@/types/domain";
import { activeRequestIds, cachedMatchTotal, findCachedMatch } from "./utils";

/** Request lookup used to mark bookkeepers who already have an active request. */
const activeRequestsKey = [...queryKeys.requestsAll, "active-lookup"] as const;
/** Engagement lookup for the "Send Message" button (prefix of `engagements`). */
const engagementLookupKey = [
  ...queryKeys.engagements,
  "matches-lookup",
] as const;

export function fetchMatches(params: ListParams) {
  return getPage<BookkeeperMatch>("/match-bookkeepers", params);
}

/** AI-ranked bookkeepers for the approved business (403 until approved). */
export function useMatches(params: ListParams, enabled = true) {
  const { status } = useSession();
  return useQuery({
    queryKey: queryKeys.matches(params),
    queryFn: () => fetchMatches(params),
    enabled: enabled && status === "authenticated",
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

export function useBookkeeper(id: Id) {
  return useQuery({
    queryKey: queryKeys.bookkeeper(id),
    queryFn: () => getData<Bookkeeper>(`/bookkeeper/${encodeURIComponent(id)}`),
    enabled: Boolean(id),
    retry: (count, error) => getErrorStatus(error) !== 404 && count < 2,
  });
}

export type ReviewList = { data: Review[]; meta?: ReviewSummary };

export async function fetchReviews(userId: Id): Promise<ReviewList> {
  const { data } = await api.get<ApiEnvelope<Review[], ReviewSummary>>(
    `/reviews/user/${encodeURIComponent(userId)}`,
  );
  return { data: data.data ?? [], meta: data.meta };
}

export function useBookkeeperReviews(userId?: Id) {
  return useQuery({
    queryKey: queryKeys.reviewsFor(userId ?? ""),
    queryFn: () => fetchReviews(userId as Id),
    enabled: Boolean(userId),
  });
}

/** The owner's requests; a 404 means "none yet". */
export async function fetchMyRequests() {
  try {
    const { data } = await getPage<InterviewRequest>("/request/my-requests", {
      limit: 100,
    });
    return data;
  } catch (error) {
    if (getErrorStatus(error) === 404) return [];
    throw error;
  }
}

export function useMyActiveRequests(enabled = true) {
  const { status } = useSession();
  return useQuery({
    queryKey: activeRequestsKey,
    queryFn: fetchMyRequests,
    enabled: enabled && status === "authenticated",
    staleTime: 30_000,
  });
}

/**
 * Which bookkeepers already have a pending/accepted request: the server list
 * plus ids marked locally right after a request (or a 409) for instant feedback.
 */
export function useRequestedBookkeepers(enabled = true) {
  const { data } = useMyActiveRequests(enabled);
  const [local, setLocal] = useState<ReadonlySet<Id>>(() => new Set());
  const server = useMemo(() => activeRequestIds(data), [data]);
  const isRequested = useCallback(
    (id: Id) => server.has(id) || local.has(id),
    [server, local],
  );
  const markRequested = useCallback(
    (id: Id) => setLocal((prev) => new Set(prev).add(id)),
    [],
  );
  return { isRequested, markRequested };
}

export function useMyEngagements(enabled = true) {
  const { status } = useSession();
  return useQuery({
    queryKey: engagementLookupKey,
    queryFn: async () => {
      const list = await getData<Engagement[]>("/engagement");
      return Array.isArray(list) ? list : [];
    },
    enabled: enabled && status === "authenticated",
    staleTime: 60_000,
  });
}

export function useRequestInterview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      bookkeeperId,
      body,
    }: {
      bookkeeperId: Id;
      body: InterviewRequestInput;
    }) =>
      sendData<InterviewRequest>(
        "post",
        `/request/${encodeURIComponent(bookkeeperId)}`,
        body,
      ),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.requestsAll });
      queryClient.invalidateQueries({ queryKey: queryKeys.overview });
    },
  });
}

/** Match score and list total from whatever match pages are already cached. */
export function useCachedMatchInfo(bookkeeperId: Id) {
  const queryClient = useQueryClient();
  const entries = queryClient.getQueriesData<Paginated<BookkeeperMatch>>({
    queryKey: queryKeys.matchesAll,
  });
  return {
    match: findCachedMatch(
      entries.map(([, data]) => data),
      bookkeeperId,
    ),
    total: cachedMatchTotal(
      entries.map(([key, data]) => ({
        params: key[1] as ListParams | undefined,
        meta: data?.meta,
      })),
    ),
  };
}
