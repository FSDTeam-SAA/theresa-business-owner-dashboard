import Image from "next/image";
import Link from "next/link";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  isUnread,
  senderName,
  senderPhoto,
  threadHref,
  type RecentMessage,
} from "../utils";

function MessageRow({
  message,
  myId,
}: {
  message: RecentMessage;
  myId?: string;
}) {
  const unread = isUnread(message, myId);
  const name = senderName(message, myId);
  return (
    <li className="border-b-[0.5px] border-[#64748b82] py-3 first:pt-0 last:border-b-0 last:pb-0">
      <Link
        href={threadHref(message)}
        className="flex items-center gap-2 rounded-[4px] focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:outline-none"
      >
        <UserAvatar name={name} src={senderPhoto(message)} size={40} />
        <div className="flex min-w-0 flex-1 items-start gap-2">
          <div className="flex min-w-0 flex-1 flex-col gap-[9px] font-onest text-[14px] leading-[1.2]">
            <div className="flex items-center justify-between gap-3">
              <p
                className={cn(
                  "min-w-0 flex-1 truncate font-medium",
                  unread ? "text-ink" : "text-ink-400",
                )}
              >
                {name}
              </p>
              <p className="shrink-0 font-light whitespace-nowrap text-grey-200">
                <time dateTime={message.createdAt}>
                  {timeAgo(message.createdAt)}
                </time>
              </p>
            </div>
            <p className="truncate font-light text-grey-200">{message.text}</p>
          </div>
          {unread ? (
            <>
              <Image
                src="/images/dashboard/overview/unread-dot.svg"
                alt=""
                width={7}
                height={7}
                className="shrink-0"
              />
              <span className="sr-only">Unread</span>
            </>
          ) : null}
        </div>
      </Link>
    </li>
  );
}

/** "Recent Messages" card (Figma 11400:9878): latest 5 engagement messages. */
export function RecentMessages({
  messages,
  loading,
  myId,
}: {
  messages?: RecentMessage[];
  loading: boolean;
  myId?: string;
}) {
  return (
    <section
      aria-labelledby="recent-messages-title"
      className="flex w-full flex-col gap-6 rounded-[8px] bg-white p-4 drop-shadow-[4px_4px_5px_rgba(0,0,0,0.12)]"
    >
      <div className="flex flex-col gap-2 font-onest leading-[1.2]">
        <h2
          id="recent-messages-title"
          className="text-[18px] font-semibold text-ink"
        >
          Recent Messages
        </h2>
        <p className="text-[14px] font-light text-grey-200">
          Your latest client conversations.
        </p>
      </div>

      <div className="px-4 py-2">
        {loading ? (
          <div role="status" aria-live="polite" className="flex flex-col gap-4">
            <span className="sr-only">Loading messages…</span>
            {Array.from({ length: 2 }, (_, index) => (
              <div key={index} className="flex items-center gap-2">
                <Skeleton className="size-10 rounded-full bg-brand-50" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-4 w-1/3 bg-brand-50" />
                  <Skeleton className="h-4 w-2/3 bg-brand-50" />
                </div>
              </div>
            ))}
          </div>
        ) : messages?.length ? (
          <ul className="flex flex-col">
            {messages.map((message) => (
              <MessageRow key={message._id} message={message} myId={myId} />
            ))}
          </ul>
        ) : (
          <p className="py-6 text-center font-onest text-[14px] font-light text-grey-200">
            No messages yet
          </p>
        )}
      </div>

      <Link
        href="/dashboard/messages"
        className="flex h-12 w-full items-center justify-center rounded-[4px] border border-brand-900 px-4 py-2 font-onest text-[16px] leading-[1.2] font-medium text-brand-900 hover:bg-brand-50 focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:outline-none"
      >
        View All Messages
      </Link>
    </section>
  );
}
