"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { timeAgo } from "@/lib/format";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationList,
  useUnreadNotifications,
} from "../hooks/use-notifications";
import type { AppNotification } from "../types";

/** Only follow in-app paths from notifications (never absolute URLs). */
function safeLink(link?: string) {
  return link && link.startsWith("/") && !link.startsWith("//") ? link : null;
}

/**
 * Notifications center (proposal: Bookkeeper & Business Owner portals).
 * Not in the Figma header; kept compact so it sits beside the avatar.
 */
export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const unread = useUnreadNotifications();
  const list = useNotificationList(open);
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const count = unread.data ?? 0;

  function openItem(item: AppNotification) {
    if (!item.readAt) markRead.mutate(item._id);
    const link = safeLink(item.link);
    if (link) router.push(link);
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        aria-label={
          count
            ? `Notifications, ${count} unread`
            : "Notifications, none unread"
        }
        className="relative flex size-12 shrink-0 items-center justify-center rounded-full bg-white text-brand-900 transition hover:bg-brand-100 focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:outline-none"
      >
        <Bell aria-hidden className="size-6" />
        {count > 0 ? (
          <span
            aria-hidden
            className="absolute -top-0.5 -right-0.5 flex min-w-5 items-center justify-center rounded-full bg-brand-900 px-1 font-onest text-[11px] leading-5 font-medium text-white"
          >
            {count > 99 ? "99+" : count}
          </span>
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-[min(92vw,380px)] p-0 font-onest"
      >
        <div className="flex items-center justify-between px-4 py-3">
          <DropdownMenuLabel className="p-0 text-[16px] font-medium text-brand-900">
            Notifications
          </DropdownMenuLabel>
          {count > 0 ? (
            <button
              type="button"
              className="text-[13px] text-brand-400 underline-offset-2 hover:underline disabled:opacity-50"
              disabled={markAll.isPending}
              onClick={(event) => {
                event.preventDefault();
                markAll.mutate();
              }}
            >
              Mark all as read
            </button>
          ) : null}
        </div>
        <DropdownMenuSeparator className="m-0" />
        <div className="max-h-[420px] overflow-y-auto">
          {list.isPending ? (
            <p className="px-4 py-6 text-[14px] text-muted-text">Loading…</p>
          ) : list.isError ? (
            <p className="px-4 py-6 text-[14px] text-muted-text">
              Couldn’t load notifications.{" "}
              <button
                type="button"
                className="underline"
                onClick={(event) => {
                  event.preventDefault();
                  void list.refetch();
                }}
              >
                Retry
              </button>
            </p>
          ) : list.data.data.length === 0 ? (
            <p className="px-4 py-6 text-[14px] text-muted-text">
              You’re all caught up.
            </p>
          ) : (
            list.data.data.map((item) => (
              <DropdownMenuItem
                key={item._id}
                onSelect={() => openItem(item)}
                className="flex cursor-pointer items-start gap-3 rounded-none px-4 py-3"
              >
                <span
                  aria-hidden
                  className={`mt-1.5 size-2 shrink-0 rounded-full ${item.readAt ? "bg-transparent" : "bg-brand-900"}`}
                />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span
                    className={`text-[14px] leading-snug text-brand-900 ${item.readAt ? "font-light" : "font-medium"}`}
                  >
                    {item.title}
                    {item.readAt ? null : (
                      <span className="sr-only"> (unread)</span>
                    )}
                  </span>
                  {item.body ? (
                    <span className="line-clamp-2 text-[13px] text-muted-text">
                      {item.body}
                    </span>
                  ) : null}
                  <span className="text-[12px] text-muted-text">
                    {timeAgo(item.createdAt)}
                  </span>
                </span>
              </DropdownMenuItem>
            ))
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
