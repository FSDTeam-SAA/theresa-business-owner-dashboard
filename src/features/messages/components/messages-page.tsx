"use client";

import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useMemo, useRef } from "react";
import { getErrorMessage, getErrorStatus } from "@/lib/http";
import { cn } from "@/lib/utils";
import {
  useEngagementMessages,
  useMarkThreadRead,
  useMessagesInbox,
  useSendMessage,
  useSupportMessages,
  useUnreadThreads,
} from "../api";
import {
  buildThreadList,
  isMine,
  newestPersistedId,
  SUPPORT_THREAD,
  toChronological,
  type ThreadSummary,
} from "../utils";
import { ThreadList } from "./thread-list";
import { ThreadView } from "./thread-view";

function threadError(error: unknown) {
  if (getErrorStatus(error) === 403)
    return "This conversation opens once the contract is active and paid.";
  return getErrorMessage(error);
}

export function MessagesPage() {
  const searchParams = useSearchParams();
  const requested = searchParams.get("thread");
  const selectedId = requested || SUPPORT_THREAD;
  const isSupport = selectedId === SUPPORT_THREAD;
  const { data: session } = useSession();
  const userId = session?.user?.id;

  const inbox = useMessagesInbox();
  const unread = useUnreadThreads();
  const threads = useMemo(
    () => buildThreadList(inbox.data, unread.data),
    [inbox.data, unread.data],
  );

  const support = useSupportMessages(isSupport);
  const engagement = useEngagementMessages(isSupport ? null : selectedId);
  const send = useSendMessage(selectedId);
  const markRead = useMarkThreadRead();

  const messages = useMemo(
    () =>
      isSupport
        ? toChronological([support.data ?? []])
        : toChronological(engagement.data?.pages ?? []),
    [isSupport, support.data, engagement.data],
  );

  const thread: ThreadSummary = threads.find((item) => item.id === selectedId) ?? {
    id: selectedId,
    kind: "engagement",
    name: "Conversation",
    subtitle: "Bookkeeper",
    preview: "",
    unreadCount: 0,
  };

  // Mark an engagement thread read when it opens and whenever a newer message
  // from the bookkeeper arrives. One PATCH per newest id.
  const newestId = newestPersistedId(messages);
  const newest = messages.find((message) => message._id === newestId);
  const needsRead =
    !isSupport &&
    Boolean(newestId) &&
    (thread.unreadCount > 0 || (newest ? !isMine(newest, userId) : false));
  const markedRef = useRef<string>("");
  const { mutate: markThreadRead } = markRead;
  useEffect(() => {
    if (!needsRead || !newestId) return;
    const marker = `${selectedId}:${newestId}`;
    if (markedRef.current === marker) return;
    markedRef.current = marker;
    markThreadRead({ engagementId: selectedId, through: newestId });
  }, [needsRead, newestId, selectedId, markThreadRead]);

  const active = isSupport ? support : engagement;
  const canSend =
    Boolean(userId) && !active.isPending && !(active.isError && !messages.length);

  async function handleSend(text: string, files: File[]) {
    try {
      await send.mutateAsync({ text, files });
      return true;
    } catch {
      return false;
    }
  }

  return (
    <div className="flex h-[calc(100dvh-77px)] min-h-[480px] w-full lg:h-dvh">
      <ThreadList
        threads={threads}
        selectedId={selectedId}
        isPending={inbox.isPending}
        error={inbox.isError ? getErrorMessage(inbox.error) : undefined}
        onRetry={() => {
          void inbox.refetch();
          void unread.refetch();
        }}
        className={cn(
          "w-full shrink-0 lg:flex lg:w-[340px]",
          requested ? "hidden" : "flex",
        )}
      />
      <ThreadView
        key={selectedId}
        thread={thread}
        messages={messages}
        userId={userId}
        isPending={active.isPending}
        error={
          active.isError && !messages.length ? threadError(active.error) : undefined
        }
        onRetry={() => void active.refetch()}
        hasMore={!isSupport && Boolean(engagement.hasNextPage)}
        loadingMore={engagement.isFetchingNextPage}
        onLoadMore={() => void engagement.fetchNextPage()}
        onSend={handleSend}
        sending={send.isPending}
        canSend={canSend}
        allowAttachments={!isSupport}
        className={cn("flex-1 lg:flex", requested ? "flex" : "hidden")}
      />
    </div>
  );
}
