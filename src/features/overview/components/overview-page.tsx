"use client";

import { useSyncExternalStore } from "react";
import { useSession } from "next-auth/react";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { ErrorState } from "@/components/shared/query-states";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser } from "@/features/account/api";
import { getErrorMessage } from "@/lib/http";
import { cn } from "@/lib/utils";
import { useEngagements, useMatchCount, useOverview } from "../api";
import { countCompleted, greetingFor, greetingTitle } from "../utils";
import { ApplicationStatusCard } from "./application-status-card";
import { RecentMessages } from "./recent-messages";

const noopSubscribe = () => () => {};
const localHour = () => new Date().getHours();
const serverHour = () => null;

type Stat = {
  label: string;
  /** Figma dot colours: success, warning, success, info. */
  dot: string;
  value: number | string | undefined;
  loading: boolean;
};

function StatCard({ label, dot, value, loading }: Stat) {
  return (
    <div className="flex min-h-[139px] items-center rounded-[8px] bg-mist-50 p-4 drop-shadow-[0px_4px_3px_rgba(0,0,0,0.1)]">
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-4">
        <p className="font-wix text-[14px] leading-[1.2] text-grey-300">
          {label}
        </p>
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className={cn("size-3 shrink-0 rounded-full", dot)}
          />
          {loading ? (
            <Skeleton className="h-[29px] w-12 rounded-[4px] bg-brand-50" />
          ) : (
            <p className="min-w-0 flex-1 font-onest text-[24px] leading-[1.2] font-semibold text-brand-900">
              {value ?? "—"}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/** Dashboard Overview (Figma 11400:9698). */
export function OverviewPage() {
  const { data: session } = useSession();
  const { data: user } = useCurrentUser();
  const overview = useOverview();
  const approved = overview.data?.businessStatus === "approved";
  const matches = useMatchCount(approved);
  const engagements = useEngagements();

  const hour = useSyncExternalStore(noopSubscribe, localHour, serverHour);
  const greeting = hour === null ? "Welcome" : greetingFor(hour);
  const title = greetingTitle(
    greeting,
    overview.data?.businessName,
    user?.firstName ?? session?.user?.name?.split(" ")[0],
  );

  const data = overview.data;
  const stats: Stat[] = [
    {
      label: "AI Matches Found",
      dot: "bg-success",
      value: approved && !matches.isError ? matches.data : "—",
      loading: overview.isPending || (approved && matches.isPending),
    },
    {
      label: "Pending Interviews",
      dot: "bg-warning",
      value: data?.pendingRequestsCount,
      loading: overview.isPending,
    },
    {
      label: "Active Projects",
      dot: "bg-success",
      value: data?.activeEngagementsCount,
      loading: overview.isPending,
    },
    {
      label: "Completed Projects",
      dot: "bg-info",
      value: engagements.isError ? "—" : countCompleted(engagements.data),
      loading: engagements.isPending,
    },
  ];

  return (
    <>
      <DashboardHeader
        title={title}
        subtitle="Here is your hiring activity and AI match status."
        titleClassName="font-medium"
      />
      <div className="flex w-full max-w-[1534px] flex-col gap-6 px-4 py-6 sm:p-6">
        {overview.isError ? (
          <ErrorState
            message={getErrorMessage(overview.error)}
            onRetry={() => overview.refetch()}
          />
        ) : (
          <>
            {data && data.businessStatus !== "approved" ? (
              <ApplicationStatusCard status={data.businessStatus} />
            ) : null}
            <section
              aria-label="Hiring summary"
              className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4"
            >
              {stats.map((stat) => (
                <StatCard key={stat.label} {...stat} />
              ))}
            </section>
            <RecentMessages
              messages={data?.recentMessages}
              loading={overview.isPending}
              myId={session?.user?.id}
            />
          </>
        )}
      </div>
    </>
  );
}
