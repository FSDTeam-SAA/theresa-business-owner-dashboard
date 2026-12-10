"use client";

import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ThreadSummary } from "../utils";
import { ThreadAvatar } from "./thread-avatar";

export const EMPTY_ENGAGEMENTS_TEXT =
  "Conversations with your bookkeepers appear here once a contract is signed and paid.";

function ThreadRow({
  thread,
  selected,
}: {
  thread: ThreadSummary;
  selected: boolean;
}) {
  const unread = thread.unreadCount > 0;
  return (
    <li>
      <Link
        href={`/dashboard/messages?thread=${encodeURIComponent(thread.id)}`}
        scroll={false}
        aria-current={selected ? "page" : undefined}
        className={cn(
          "flex w-full items-start gap-2 py-4 pr-5 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-400",
          selected
            ? "border-b border-l-2 border-brand-900 bg-brand-50 pb-[17px] pl-[22px]"
            : "pl-5 hover:bg-brand-50/60",
        )}
      >
        <ThreadAvatar thread={thread} size={60} />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex flex-col gap-0.5 leading-[1.2]">
            <span className="flex items-center justify-between gap-2">
              <span className="truncate font-onest text-[16px] font-normal text-[#102a2b]">
                {thread.name}
              </span>
              {thread.lastAt ? (
                <time
                  dateTime={thread.lastAt}
                  className="shrink-0 font-onest text-[12px] font-light text-muted-text"
                >
                  {timeAgo(thread.lastAt)}
                </time>
              ) : null}
            </span>
            <span className="truncate font-onest text-[12px] font-light text-muted-text">
              {thread.subtitle}
            </span>
          </span>
          <span
            className={cn(
              "truncate font-onest text-[14px] leading-[1.2]",
              selected || unread
                ? "font-normal text-[#102a2b]"
                : "font-light text-muted-text",
            )}
          >
            {thread.preview}
          </span>
        </span>
        {unread ? (
          <span className="shrink-0 pt-1.5">
            <span className="block size-2 rounded-[4px] bg-brand-900" />
            <span className="sr-only">
              {thread.unreadCount} unread{" "}
              {thread.unreadCount === 1 ? "message" : "messages"}
            </span>
          </span>
        ) : null}
      </Link>
    </li>
  );
}

export function ThreadList({
  threads,
  selectedId,
  isPending,
  error,
  onRetry,
  className,
}: {
  threads: ThreadSummary[];
  selectedId: string;
  isPending: boolean;
  error?: string;
  onRetry: () => void;
  className?: string;
}) {
  const [support, ...engagements] = threads;

  return (
    <nav
      aria-label="Conversations"
      className={cn("flex min-h-0 flex-col bg-mist", className)}
    >
      <div className="shrink-0 border-b border-[#e6ebea] px-5 pt-5 pb-[21px]">
        <h1 className="font-onest text-[26px] leading-[1.2] font-medium text-brand-900 sm:text-[32px]">
          Messages
        </h1>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <ul>
          {support ? (
            <ThreadRow thread={support} selected={selectedId === support.id} />
          ) : null}
          {engagements.map((thread) => (
            <ThreadRow
              key={thread.id}
              thread={thread}
              selected={selectedId === thread.id}
            />
          ))}
        </ul>
        {isPending ? (
          <div role="status" className="flex flex-col gap-4 px-5 py-4">
            <span className="sr-only">Loading conversations…</span>
            {[0, 1].map((index) => (
              <div key={index} className="flex items-center gap-2">
                <Skeleton className="size-[60px] rounded-full bg-brand-50" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-4 w-2/3 bg-brand-50" />
                  <Skeleton className="h-3 w-full bg-brand-50" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div role="alert" className="flex flex-col items-start gap-2 px-5 py-4">
            <p className="font-onest text-[14px] leading-[1.4] text-alert">
              {error}
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="cursor-pointer rounded-[8px] border border-brand-800 px-4 py-2 font-onest text-[14px] font-medium text-brand-800 hover:bg-brand-50"
            >
              Try again
            </button>
          </div>
        ) : engagements.length === 0 ? (
          <p className="px-5 py-4 font-onest text-[14px] leading-[1.5] font-light text-muted-text">
            {EMPTY_ENGAGEMENTS_TEXT}
          </p>
        ) : null}
      </div>
    </nav>
  );
}
