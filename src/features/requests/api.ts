"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  getErrorStatus,
  getPage,
  sendData,
  type ListParams,
  type Paginated,
} from "@/lib/http";
import { queryKeys } from "@/lib/query-keys";
import type { Id, InterviewRequest, MeetingSchedule } from "@/types/domain";

/**
 * `my-requests` / `my-schedules` answer 404 ("Bookkeeper or Business Owner
 * profile not found") before the owner has applied. That is an empty state,
 * not an error, so it is reported as `missingProfile`.
 */
export type OwnerPage<T> = Paginated<T> & { missingProfile?: boolean };

async function getOwnerPage<T>(
  url: string,
  params: ListParams,
): Promise<OwnerPage<T>> {
  try {
    return await getPage<T>(url, params);
  } catch (error) {
    if (getErrorStatus(error) === 404)
      return {
        data: [],
        meta: { page: 1, limit: params.limit ?? 10, total: 0 },
        missingProfile: true,
      };
    throw error;
  }
}

export function useMyRequests(params: ListParams) {
  return useQuery({
    queryKey: queryKeys.requests(params),
    queryFn: () => getOwnerPage<InterviewRequest>("/request/my-requests", params),
    placeholderData: keepPreviousData,
  });
}

export function useMyMeetings(params: ListParams) {
  return useQuery({
    queryKey: queryKeys.meetings(params),
    queryFn: () =>
      getOwnerPage<MeetingSchedule>("/meeting-schedule/my-schedules", params),
    placeholderData: keepPreviousData,
  });
}

export function useUpdateMeetingStatus() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: Id; status: "completed" | "cancelled" }) =>
      sendData<MeetingSchedule>(
        "patch",
        `/meeting-schedule/${encodeURIComponent(id)}/status`,
        { status },
      ),
    onSettled: () => {
      void client.invalidateQueries({ queryKey: queryKeys.meetingsAll });
      void client.invalidateQueries({ queryKey: queryKeys.overview });
    },
  });
}
