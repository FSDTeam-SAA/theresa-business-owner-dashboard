"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { useRef } from "react";
import { toast } from "sonner";
import { useRealtimeConnected } from "@/Providers/RealtimeProvider";
import { getData, getErrorMessage, sendData, toFormData } from "@/lib/http";
import { queryKeys } from "@/lib/query-keys";
import { pollInterval } from "@/lib/realtime-sync";
import type { VaultDocument } from "@/features/documents/types";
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
const UPLOAD_TIMEOUT_MS = 60_000;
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
  const connected = useRealtimeConnected();
  return useQuery({
    queryKey: queryKeys.inbox,
    queryFn: () => getData<MessagesInbox>("/engagement/messages/inbox"),
    enabled,
    refetchInterval: pollInterval(connected, INBOX_POLL_MS),
  });
}

export function useUnreadThreads() {
  const enabled = useAuthed();
  const connected = useRealtimeConnected();
  return useQuery({
    queryKey: unreadKey,
    queryFn: () => getData<UnreadThread[]>("/engagement/inbox/me"),
    enabled,
    refetchInterval: pollInterval(connected, INBOX_POLL_MS),
  });
}

export function useSupportMessages(enabled: boolean) {
  const authed = useAuthed();
  const connected = useRealtimeConnected();
  return useQuery({
    queryKey: queryKeys.supportThread,
    queryFn: () => getData<SupportMessage[]>("/engagement/support/messages"),
    enabled: authed && enabled,
    refetchInterval: pollInterval(connected, THREAD_POLL_MS),
  });
}

export function useEngagementMessages(engagementId: string | null) {
  const authed = useAuthed();
  const connected = useRealtimeConnected();
  return useInfiniteQuery({
    queryKey: queryKeys.thread(engagementId ?? ""),
    queryFn: ({ pageParam }) =>
      getData<EngagementMessage[]>(`/engagement/${engagementId}/messages`, {
        params: pageParam ? { before: pageParam } : undefined,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => nextCursor(lastPage),
    enabled: authed && Boolean(engagementId),
    refetchInterval: pollInterval(connected, THREAD_POLL_MS),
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

/** A file that could not be uploaded; the message is not sent. */
export class AttachmentUploadError extends Error {
  constructor(fileName: string, cause: unknown) {
    super(`Could not upload "${fileName}": ${getErrorMessage(cause, "upload failed")}`);
    this.name = "AttachmentUploadError";
  }
}

export type SendMessageInput = { text: string; files?: File[] };

/**
 * Sends to Platform Support (text only) or an engagement thread. Text-only
 * messages get an optimistic bubble that is rolled back (and the draft handed
 * back) if the API rejects it. With files, each is uploaded to the vault under
 * the engagement first; the message is sent only when every upload succeeded.
 */
export function useSendMessage(threadId: string) {
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const userId = session?.user?.id ?? "";
  const isSupport = threadId === SUPPORT_THREAD;
  const key = isSupport ? queryKeys.supportThread : queryKeys.thread(threadId);
  // Files already uploaded by a failed attempt, so a retry does not duplicate them.
  const uploaded = useRef(new WeakMap<File, string>());

  async function uploadAll(files: File[]) {
    const ids = await Promise.allSettled(
      files.map(async (file) => {
        const known = uploaded.current.get(file);
        if (known) return known;
        try {
          const doc = await sendData<VaultDocument>(
            "post",
            "/documents",
            toFormData(
              { category: "other", engagementId: threadId },
              { file },
            ),
            { timeout: UPLOAD_TIMEOUT_MS },
          );
          uploaded.current.set(file, doc._id);
          return doc._id;
        } catch (error) {
          throw new AttachmentUploadError(file.name, error);
        }
      }),
    );
    const failed = ids.find((entry) => entry.status === "rejected");
    if (failed?.status === "rejected") throw failed.reason;
    return ids.map((entry) => (entry as PromiseFulfilledResult<string>).value);
  }

  return useMutation({
    mutationFn: async ({ text, files = [] }: SendMessageInput) => {
      if (isSupport) {
        return sendData<ChatMessage>("post", "/engagement/support/messages", {
          text,
        });
      }
      const attachments = files.length ? await uploadAll(files) : undefined;
      return sendData<ChatMessage>("post", `/engagement/${threadId}/messages`, {
        ...(text ? { text } : {}),
        ...(attachments ? { attachments } : {}),
      });
    },
    onMutate: async ({ text, files }: SendMessageInput) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData(key);
      // Uploads take a while and have no text to show: no optimistic bubble.
      if (!isSupport && files?.length) return { previous };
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
      toast.error(
        error instanceof AttachmentUploadError
          ? error.message
          : getErrorMessage(error, "Message not sent. Please try again."),
      );
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: key }),
        queryClient.invalidateQueries({ queryKey: queryKeys.inbox }),
        queryClient.invalidateQueries({ queryKey: queryKeys.overview }),
      ]),
  });
}
