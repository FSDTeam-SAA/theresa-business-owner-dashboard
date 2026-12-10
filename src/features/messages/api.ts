"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { getData, getErrorMessage, sendData } from "@/lib/http";
import { queryKeys } from "@/lib/query-keys";
import type {
  EngagementMessage,
  MessagesInbox,
  SupportMessage,
} from "@/types/domain";
import {
  makeOptimisticMessage,
  nextCursor,
  SUPPORT_THREAD,
  type ChatMessage,
  type UnreadThread,
} from "./utils";

const INBOX_POLL_MS = 15_000;
const THREAD_POLL_MS = 5_000;

/** Prefixed by `queryKeys.inbox`, so invalidating the inbox refreshes both. */
const unreadKey = [...queryKeys.inbox, "unread"] as const;

type ThreadPages = InfiniteData<EngagementMessage[], string | undefined>;

function useAuthed() {
  const { status } = useSession();
  return status === "authenticated";
}

export function useMessagesInbox() {
  const enabled = useAuthed();
  return useQuery({
    queryKey: queryKeys.inbox,
    queryFn: () => getData<MessagesInbox>("/engagement/messages/inbox"),
    enabled,
    refetchInterval: INBOX_POLL_MS,
  });
}

export function useUnreadThreads() {
  const enabled = useAuthed();
  return useQuery({
    queryKey: unreadKey,
    queryFn: () => getData<UnreadThread[]>("/engagement/inbox/me"),
    enabled,
    refetchInterval: INBOX_POLL_MS,
  });
}

export function useSupportMessages(enabled: boolean) {
  const authed = useAuthed();
  return useQuery({
    queryKey: queryKeys.supportThread,
    queryFn: () => getData<SupportMessage[]>("/engagement/support/messages"),
    enabled: authed && enabled,
    refetchInterval: THREAD_POLL_MS,
  });
}

export function useEngagementMessages(engagementId: string | null) {
  const authed = useAuthed();
  return useInfiniteQuery({
    queryKey: queryKeys.thread(engagementId ?? ""),
    queryFn: ({ pageParam }) =>
      getData<EngagementMessage[]>(`/engagement/${engagementId}/messages`, {
        params: pageParam ? { before: pageParam } : undefined,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => nextCursor(lastPage),
    enabled: authed && Boolean(engagementId),
    refetchInterval: THREAD_POLL_MS,
    // 403 (not active/paid) will not fix itself on retry.
    retry: 1,
  });
}

export function useMarkThreadRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ engagementId, through }: { engagementId: string; through: string }) =>
      sendData<unknown>("patch", `/engagement/${engagementId}/messages/read`, {
        through,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: unreadKey }),
  });
}

/**
 * Sends to Platform Support or an engagement thread with an optimistic bubble
 * that is rolled back (and the draft handed back) if the API rejects it.
 */
export function useSendMessage(threadId: string) {
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const userId = session?.user?.id ?? "";
  const isSupport = threadId === SUPPORT_THREAD;
  const key = isSupport ? queryKeys.supportThread : queryKeys.thread(threadId);

  return useMutation({
    mutationFn: (text: string) =>
      sendData<ChatMessage>(
        "post",
        isSupport
          ? "/engagement/support/messages"
          : `/engagement/${threadId}/messages`,
        { text },
      ),
    onMutate: async (text: string) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData(key);
      const optimistic = makeOptimisticMessage(text, userId);
      if (isSupport) {
        queryClient.setQueryData<SupportMessage[]>(key, (old) => [
          { ...optimistic, userId },
          ...(old ?? []),
        ]);
      } else {
        queryClient.setQueryData<ThreadPages>(key, (old) => {
          const message = { ...optimistic, engagementId: threadId };
          if (!old) return { pages: [[message]], pageParams: [undefined] };
          const [first = [], ...rest] = old.pages;
          return { ...old, pages: [[message, ...first], ...rest] };
        });
      }
      return { previous };
    },
    onError: (error, _text, context) => {
      queryClient.setQueryData(key, context?.previous);
      toast.error(getErrorMessage(error, "Message not sent. Please try again."));
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: key }),
        queryClient.invalidateQueries({ queryKey: queryKeys.inbox }),
        queryClient.invalidateQueries({ queryKey: queryKeys.overview }),
      ]),
  });
}
