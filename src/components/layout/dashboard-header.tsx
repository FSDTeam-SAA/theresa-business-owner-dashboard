"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { UserAvatar } from "@/components/shared/user-avatar";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import { useCurrentUser } from "@/features/account/api";
import { fullName } from "@/lib/format";
import { cn } from "@/lib/utils";
import { MaskIcon } from "./mask-icon";

type DashboardHeaderProps = {
  title: string;
  subtitle?: string;
  /** Rendered next to the title, e.g. a status pill. */
  badge?: React.ReactNode;
  back?: { href: string; label: string };
  /** Figma uses a 140px strip on overview pages and 110px on detail pages. */
  compact?: boolean;
  titleClassName?: string;
};

/** Page header bar (Figma: deep-teal-50 strip with the owner's avatar). */
export function DashboardHeader({
  title,
  subtitle,
  badge,
  back,
  compact = false,
  titleClassName,
}: DashboardHeaderProps) {
  const { data: session } = useSession();
  const { data: user } = useCurrentUser();
  const name = user
    ? fullName(user, session?.user?.name)
    : (session?.user?.name ?? "");

  return (
    <header
      className={cn(
        "flex items-center bg-brand-50 px-4 py-5 sm:px-10",
        compact ? "min-h-[110px]" : "min-h-[140px]",
      )}
    >
      <div className="flex w-full items-center justify-between gap-6">
        <div className="flex min-w-0 flex-col gap-2">
          {back ? (
            <Link
              href={back.href}
              className="flex w-fit items-center gap-2 font-onest text-[14px] leading-[1.2] font-light text-muted-text hover:text-brand-900"
            >
              <MaskIcon
                src="/images/dashboard/arrow-up-line.svg"
                size={18}
                className="-rotate-90"
              />
              {back.label}
            </Link>
          ) : null}
          <div className="flex flex-wrap items-center gap-3">
            <h1
              className={cn(
                "font-onest text-[26px] leading-[1.2] font-semibold text-brand-900 sm:text-[32px]",
                titleClassName,
              )}
            >
              {title}
            </h1>
            {badge}
          </div>
          {subtitle ? (
            <p className="font-onest text-[16px] leading-[1.2] font-light text-muted-text sm:text-[20px]">
              {subtitle}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-4">
          <NotificationBell />
          <Link
            href="/dashboard/settings"
            aria-label="Account settings"
            className="shrink-0 rounded-full focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:outline-none"
          >
            <UserAvatar
              name={name || "Account"}
              src={user?.profilePicture ?? session?.user?.image}
              size={70}
              className="size-[56px]! sm:size-[70px]!"
            />
          </Link>
        </div>
      </div>
    </header>
  );
}
