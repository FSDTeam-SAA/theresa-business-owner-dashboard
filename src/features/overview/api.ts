"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { getData, getPage } from "@/lib/http";
import { queryKeys } from "@/lib/query-keys";
import type {
  BookkeeperMatch,
  BusinessOverview,
  Engagement,
} from "@/types/domain";

const MATCH_COUNT_PARAMS = { page: 1, limit: 1 };

export function fetchOverview() {
  return getData<BusinessOverview>("/dashboard/business");
}

/** `GET /engagement` returns a plain array (newest first, max 100). */
export function fetchEngagements() {
  return getData<Engagement[]>("/engagement");
}

export function useOverview() {
  const { status } = useSession();
  return useQuery({
    queryKey: queryKeys.overview,
    queryFn: fetchOverview,
    enabled: status === "authenticated",
    staleTime: 30_000,
  });
}

/**
 * Total AI matches (`meta.total`). Only approved businesses may call the
 * matcher; it answers 403 otherwise, so callers pass `enabled`.
 */
export function useMatchCount(enabled: boolean) {
  const { status } = useSession();
  return useQuery({
    queryKey: queryKeys.matches(MATCH_COUNT_PARAMS),
    queryFn: () => getPage<BookkeeperMatch>("/match-bookkeepers", MATCH_COUNT_PARAMS),
    enabled: enabled && status === "authenticated",
    staleTime: 60_000,
    select: (page) => page.meta.total,
  });
}

export function useEngagements() {
  const { status } = useSession();
  return useQuery({
    queryKey: queryKeys.engagements,
    queryFn: fetchEngagements,
    enabled: status === "authenticated",
    staleTime: 30_000,
  });
}
