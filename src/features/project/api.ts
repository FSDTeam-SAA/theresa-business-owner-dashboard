"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { sendData } from "@/lib/http";
import { queryKeys } from "@/lib/query-keys";
import type { Engagement } from "@/types/domain";

export type MilestoneInput = {
  title: string;
  description?: string;
  dueDate?: string;
};

/** The business owner plans milestones; the bookkeeper reports progress. */
export function useMilestoneActions(engagementId: string) {
  const queryClient = useQueryClient();
  const base = `/engagement/${encodeURIComponent(engagementId)}/milestones`;
  const refresh = () =>
    queryClient.invalidateQueries({
      queryKey: queryKeys.engagement(engagementId),
    });
  return {
    add: useMutation({
      mutationFn: (input: MilestoneInput) =>
        sendData<Engagement>("post", base, input),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: ({
        id,
        ...patch
      }: { id: string } & Partial<MilestoneInput> & {
          status?: "pending" | "in_progress" | "done";
        }) =>
        sendData<Engagement>(
          "patch",
          `${base}/${encodeURIComponent(id)}`,
          patch,
        ),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: async (id: string) => {
        const { api } = await import("@/lib/api");
        await api.delete(`${base}/${encodeURIComponent(id)}`);
      },
      onSuccess: refresh,
    }),
  };
}
