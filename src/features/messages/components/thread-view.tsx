"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { LoadingRows } from "@/components/shared/query-states";
import { UserAvatar } from "@/components/shared/user-avatar";
import { asRef, fullName, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { UserRef } from "@/types/domain";
import { isMine, isTempId, type ChatMessage, type ThreadSummary } from "../utils";
import { AttachmentChips } from "./attachment-chips";
import { MessageComposer } from "./message-composer";
import { ThreadAvatar } from "./thread-avatar";

function MessageBubble({
  message,
  mine,
  thread,
}: {
  message: ChatMessage;
  mine: boolean;
  thread: ThreadSummary;
}) {
  const pending = isTempId(message._id);
  const sender = asRef<UserRef>(message.senderId);
  const stamp = (
    <time
      dateTime={message.createdAt}
      className={cn(
        "font-onest text-[12px] leading-[1.2] font-light text-muted-text",
        mine && "text-right",
      )}
    >
      {pending ? "Sending…" : timeAgo(message.createdAt)}
    </time>
  );

  if (mine) {
    return (
      <li className="flex w-full flex-col items-end gap-1">
        <span className="sr-only">You:</span>
        {message.text ? (
          <p
            className={cn(
              "max-w-[85%] rounded-tl-[14px] rounded-tr-[14px] rounded-br-[4px] rounded-bl-[14px] bg-brand-900 px-3.5 py-2.5 font-onest text-[16px] leading-[1.2] font-light wrap-break-word whitespace-pre-wrap text-mist sm:max-w-[70%]",
              pending && "opacity-70",
            )}
          >
            {message.text}
          </p>
        ) : null}
        <AttachmentChips attachments={message.attachments} mine />
        {stamp}
      </li>
    );
  }

  // Support replies come populated with the admin's photo; engagement
  // messages only carry an id, so the thread's avatar stands in.
  const senderName = sender ? fullName(sender, thread.name) : thread.name;
  return (
    <li className="flex w-full items-end gap-2.5">
      {sender?.profilePicture ? (
        <UserAvatar name={senderName} src={sender.profilePicture} size={30} />
      ) : (
        <ThreadAvatar thread={thread} size={30} />
      )}
      <div className="flex max-w-[85%] min-w-0 flex-col items-start gap-1 sm:max-w-[70%]">
        <span className="sr-only">{senderName}:</span>
        {message.text ? (
          <p className="rounded-tl-[14px] rounded-tr-[14px] rounded-br-[14px] rounded-bl-[4px] border border-[#eff1f1] bg-white px-[15px] py-[11px] font-onest text-[16px] leading-[1.2] font-light wrap-break-word whitespace-pre-wrap text-[#102a2b]">
            {message.text}
          </p>
        ) : null}
        <AttachmentChips attachments={message.attachments} mine={false} />
        {stamp}
      </div>
    </li>
  );
}

export function ThreadView({
  thread,
  messages,
  userId,
  isPending,
  error,
  onRetry,
  hasMore,
  loadingMore,
  onLoadMore,
  onSend,
  sending,
  canSend,
  allowAttachments = false,
  className,
}: {
  thread: ThreadSummary;
  messages: ChatMessage[];
  userId?: string;
  isPending: boolean;
  error?: string;
  onRetry: () => void;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  onSend: (text: string, files: File[]) => Promise<boolean>;
  sending: boolean;
  canSend: boolean;
  allowAttachments?: boolean;
  className?: string;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const nearBottom = useRef(true);
  const previous = useRef({ threadId: "", firstId: "", lastId: "", height: 0 });
  const firstId = messages[0]?._id ?? "";
  const last = messages[messages.length - 1];
  const lastId = last?._id ?? "";
  const lastIsMine = last ? isMine(last, userId) : false;

  // Bottom on open, keep position when older messages are prepended, and
  // follow new messages when I sent them or was already reading the end.
  useLayoutEffect(() => {
    const element = listRef.current;
    if (!element) return;
    const before = previous.current;
    if (before.threadId !== thread.id || (!before.lastId && lastId)) {
      element.scrollTop = element.scrollHeight;
      nearBottom.current = true;
    } else if (firstId !== before.firstId && lastId === before.lastId) {
      element.scrollTop += element.scrollHeight - before.height;
    } else if (lastId !== before.lastId && (lastIsMine || nearBottom.current)) {
      element.scrollTop = element.scrollHeight;
    }
    previous.current = {
      threadId: thread.id,
      firstId,
      lastId,
      height: element.scrollHeight,
    };
  }, [thread.id, firstId, lastId, lastIsMine]);

  return (
    <section
      aria-label={`Conversation with ${thread.name}`}
      className={cn(
        "flex min-h-0 min-w-0 flex-col border-[#b2bfbf] bg-mist lg:border-l",
        className,
      )}
    >
      <header className="flex shrink-0 items-center gap-3 border-b border-[#d5e4e3] bg-brand-50 px-4 pt-4 pb-[17px] sm:px-5 sm:pt-5 sm:pb-[21px]">
        <Link
          href="/dashboard/messages"
          aria-label="Back to conversations"
          className="-ml-1 rounded-full p-1 text-brand-900 hover:bg-brand-900/5 focus-visible:outline-2 focus-visible:outline-brand-400 lg:hidden"
        >
          <ArrowLeft className="size-6" aria-hidden="true" />
        </Link>
        <ThreadAvatar
          thread={thread}
          size={70}
          className="size-[48px]! sm:size-[70px]!"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1 sm:gap-2">
          <h2 className="truncate font-onest text-[22px] leading-[1.2] font-medium text-brand-900 sm:text-[32px]">
            {thread.name}
          </h2>
          <p className="truncate font-onest text-[14px] leading-[1.2] font-light text-muted-text sm:text-[20px]">
            {thread.subtitle}
          </p>
        </div>
      </header>

      <div
        ref={listRef}
        onScroll={(event) => {
          const element = event.currentTarget;
          nearBottom.current =
            element.scrollHeight - element.scrollTop - element.clientHeight < 80;
        }}
        className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5"
      >
        {isPending ? (
          <LoadingRows rows={3} rowClassName="h-[56px]" />
        ) : error ? (
          <div role="alert" className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="font-onest text-[16px] leading-[1.4] text-alert">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="h-10 cursor-pointer rounded-[8px] border border-brand-800 px-6 font-onest text-[14px] font-medium text-brand-800 hover:bg-brand-50"
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            {hasMore ? (
              <div className="mb-4 flex justify-center">
                <button
                  type="button"
                  onClick={onLoadMore}
                  disabled={loadingMore}
                  className="h-9 cursor-pointer rounded-[8px] border border-brand-800 px-4 font-onest text-[14px] font-medium text-brand-800 hover:bg-brand-50 disabled:cursor-wait disabled:opacity-60"
                >
                  {loadingMore ? "Loading…" : "Load earlier messages"}
                </button>
              </div>
            ) : null}
            {messages.length === 0 ? (
              <p className="py-10 text-center font-onest text-[14px] leading-[1.5] font-light text-muted-text">
                No messages yet. Say hello!
              </p>
            ) : (
              <ol
                role="log"
                aria-live="polite"
                aria-label="Messages"
                className="flex flex-col gap-4"
              >
                {messages.map((message) => (
                  <MessageBubble
                    key={message._id}
                    message={message}
                    mine={isMine(message, userId)}
                    thread={thread}
                  />
                ))}
              </ol>
            )}
          </>
        )}
      </div>

      <MessageComposer
        onSend={onSend}
        sending={sending}
        disabled={!canSend}
        allowAttachments={allowAttachments}
      />
    </section>
  );
}
