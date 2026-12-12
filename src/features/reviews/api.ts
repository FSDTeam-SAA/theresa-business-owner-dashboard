"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { useMemo, useSyncExternalStore } from "react";
import { api } from "@/lib/api";
import {
  getData,
  getErrorStatus,
  sendData,
  type ApiEnvelope,
} from "@/lib/http";
import { queryKeys } from "@/lib/query-keys";
import type { Engagement, Review, ReviewSummary } from "@/types/domain";
import { parseReviewedIds, readReviewedRaw, subscribeReviewed } from "./utils";

const myReviewsKey = ["reviews", "me"] as const;

export type CreateReviewInput = {
  engagementId: string;
  rating: number;
  comment: string;
};

function useAuthed() {
  return useSession().status === "authenticated";
}

/** `GET /engagement` returns a plain array (bookkeeperId populated). */
export function useEngagementList() {
  const enabled = useAuthed();
  return useQuery({
    queryKey: queryKeys.engagements,
    queryFn: () =>
      getData<Engagement[]>("/engagement").then((list) => list ?? []),
    enabled,
    staleTime: 30_000,
  });
}

export function useEngagementDetail(id: string) {
  const enabled = useAuthed();
  return useQuery({
    queryKey: queryKeys.engagement(id),
    queryFn: () => getData<Engagement>(`/engagement/${encodeURIComponent(id)}`),
    enabled: enabled && Boolean(id),
    retry: (count, error) => {
      const status = getErrorStatus(error);
      if (status && status >= 400 && status < 500) return false;
      return count < 2;
    },
  });
}

/** Reviews bookkeepers left for me; the rating summary lives in `meta`. */
export function useMyRatingSummary() {
  const enabled = useAuthed();
  return useQuery({
    queryKey: myReviewsKey,
    queryFn: async (): Promise<ReviewSummary> => {
      const { data } =
        await api.get<ApiEnvelope<Review[], ReviewSummary>>("/reviews/me");
      return {
        averageRating: Number(data.meta?.averageRating ?? 0),
        totalReviews: Number(data.meta?.totalReviews ?? data.data?.length ?? 0),
      };
    },
    enabled,
    staleTime: 60_000,
  });
}

export function useCreateReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateReviewInput) =>
      sendData<Review>("post", "/reviews", input),
    onSuccess: (_review, input) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.engagements }),
        queryClient.invalidateQueries({ queryKey: ["reviews"] }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.engagement(input.engagementId),
        }),
      ]),
  });
}

/** Engagement ids this browser has already reviewed (localStorage-backed). */
export function useReviewedEngagements() {
  const raw = useSyncExternalStore(
    subscribeReviewed,
    readReviewedRaw,
    () => "",
  );
  return useMemo(() => parseReviewedIds(raw), [raw]);
}

export type ReviewCycle = "30_day" | "90_day" | "final";
export type DueReview = {
  engagementId: string;
  projectTitle?: string;
  cycle: ReviewCycle;
};
export type CheckinInput = {
  engagementId: string;
  cycle: ReviewCycle;
  rating: number;
  comment: string;
  ratings?: Partial<
    Record<"communication" | "accuracy" | "timeliness" | "expertise", number>
  >;
};

/** 30-day / 90-day check-ins (and a pending final review) the API says I can submit now. */
export function useDueReviews() {
  const enabled = useAuthed();
  return useQuery({
    queryKey: ["reviews", "due"] as const,
    queryFn: () => getData<DueReview[]>("/reviews/due"),
    enabled,
    staleTime: 30_000,
  });
}

export function useSubmitCheckin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CheckinInput) =>
      sendData<Review>("post", "/reviews", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["reviews"] }),
  });
}
