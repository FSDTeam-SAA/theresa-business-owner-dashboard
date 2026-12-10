import Link from "next/link";
import { cardClass } from "@/components/shared/query-states";
import { cn } from "@/lib/utils";
import type { BusinessOverview } from "@/types/domain";

type PendingStatus = Exclude<BusinessOverview["businessStatus"], "approved">;

const COPY: Record<
  PendingStatus,
  {
    title: string;
    text: string;
    dot: string;
    action?: { href: string; label: string; primary: boolean };
  }
> = {
  not_started: {
    title: "Complete your business application",
    text: "Tell us about your business and bookkeeping needs. Once our team approves it, our AI matches you with vetted bookkeepers.",
    dot: "bg-info",
    action: { href: "/apply", label: "Start Application", primary: true },
  },
  pending: {
    title: "Your application is under review",
    text: "Our team is reviewing your business application. AI matches appear here as soon as it is approved.",
    dot: "bg-warning",
  },
  rejected: {
    title: "Your application was not approved",
    text: "Message Platform Support to update your details or ask about the decision.",
    dot: "bg-alert",
    action: {
      href: "/dashboard/messages?thread=support",
      label: "Message Support",
      primary: false,
    },
  },
};

/** Shown above the stats until the business application is approved. */
export function ApplicationStatusCard({ status }: { status: PendingStatus }) {
  const copy = COPY[status];
  return (
    <section
      aria-labelledby="application-status-title"
      role={status === "rejected" ? "alert" : undefined}
      className={cn(
        cardClass,
        "flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6",
        status === "not_started" && "border-l-4 border-brand-900",
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        <span
          aria-hidden="true"
          className={cn("mt-[5px] size-3 shrink-0 rounded-full", copy.dot)}
        />
        <div className="flex min-w-0 flex-col gap-2">
          <h2
            id="application-status-title"
            className="font-onest text-[18px] leading-[1.2] font-semibold text-ink"
          >
            {copy.title}
          </h2>
          <p className="max-w-[720px] font-onest text-[14px] leading-[1.5] font-light text-grey-300">
            {copy.text}
          </p>
        </div>
      </div>
      {copy.action ? (
        <Link
          href={copy.action.href}
          className={cn(
            "inline-flex h-12 shrink-0 items-center justify-center rounded-[8px] px-8 font-onest text-[16px] leading-[1.2] font-medium focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:outline-none",
            copy.action.primary
              ? "bg-brand-900 text-mist hover:bg-brand-800"
              : "border border-brand-900 text-brand-900 hover:bg-brand-50",
          )}
        >
          {copy.action.label}
        </Link>
      ) : null}
    </section>
  );
}
