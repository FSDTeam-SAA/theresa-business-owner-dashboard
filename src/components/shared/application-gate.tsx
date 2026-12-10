"use client";

import Link from "next/link";
import { useBusinessProfile } from "@/features/account/api";
import { getErrorMessage } from "@/lib/http";
import { EmptyState, ErrorState, LoadingRows } from "./query-states";

const actionClass =
  "inline-flex h-[48px] items-center justify-center rounded-[8px] bg-brand-900 px-10 font-onest text-[16px] leading-[1.2] font-medium text-mist hover:bg-brand-800";

/**
 * Matching and hiring require an approved business application
 * (the API answers 403 otherwise). Shows the right next step until then.
 */
export function ApplicationGate({ children }: { children: React.ReactNode }) {
  const { data: profile, isPending, isError, error, refetch } =
    useBusinessProfile();

  if (isPending) return <LoadingRows rows={2} />;
  if (isError)
    return (
      <ErrorState message={getErrorMessage(error)} onRetry={() => refetch()} />
    );
  if (!profile)
    return (
      <EmptyState
        title="Complete your business application"
        description="Tell us about your business and bookkeeping needs. Once our team approves it, our AI matches you with vetted bookkeepers."
        action={
          <Link href="/apply" className={actionClass}>
            Start Application
          </Link>
        }
      />
    );
  if (profile.status === "pending")
    return (
      <EmptyState
        title="Your application is under review"
        description="Our team is reviewing your business application. Your AI-matched bookkeepers appear here as soon as it is approved."
      />
    );
  if (profile.status === "rejected")
    return (
      <EmptyState
        title="Your application was not approved"
        description="Contact Platform Support to update your details or ask about the decision."
        action={
          <Link href="/dashboard/messages?thread=support" className={actionClass}>
            Message Support
          </Link>
        }
      />
    );
  return <>{children}</>;
}
