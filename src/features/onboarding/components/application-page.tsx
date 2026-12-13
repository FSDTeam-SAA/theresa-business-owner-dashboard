"use client";

import { useState } from "react";
import Link from "next/link";
import { MaskIcon } from "@/components/layout/mask-icon";
import {
  cardClass,
  ErrorState,
  LoadingRows,
} from "@/components/shared/query-states";
import { useBusinessProfile, useCurrentUser } from "@/features/account/api";
import { fullName } from "@/lib/format";
import { getErrorMessage } from "@/lib/http";
import { cn } from "@/lib/utils";
import type { BusinessStatus } from "@/types/domain";
import { emptyApplication } from "../schema";
import { ApplicationForm } from "./application-form";

const STATUS_COPY: Record<BusinessStatus, { label: string; text: string }> = {
  pending: {
    label: "Under review",
    text: "Our team is reviewing your application. We'll let you know as soon as it's approved.",
  },
  approved: {
    label: "Approved",
    text: "Your business is approved. Head to the dashboard to see your AI-matched bookkeepers.",
  },
  rejected: {
    label: "Not approved",
    text: "Your application was not approved. Message Platform Support to update your details.",
  },
};

const STATUS_PILL: Record<BusinessStatus, string> = {
  pending: "bg-warning/15 text-[#92400e]",
  approved: "bg-success/15 text-[#047857]",
  rejected: "bg-alert/10 text-alert",
};

function AlreadySubmitted({ status }: { status: BusinessStatus }) {
  const copy = STATUS_COPY[status];
  return (
    <div
      className={cn(
        cardClass,
        "flex w-full flex-col items-start gap-4 px-6 py-8 sm:px-8",
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-onest text-[22px] leading-[1.2] font-semibold text-brand-900 sm:text-[26px]">
          You&apos;ve already submitted your application
        </h1>
        <span
          className={cn(
            "rounded-full px-3 py-1 font-onest text-[14px] leading-[1.2] font-medium",
            STATUS_PILL[status],
          )}
        >
          {copy.label}
        </span>
      </div>
      <p className="max-w-[640px] font-onest text-[16px] leading-[1.5] font-light text-muted-text">
        {copy.text}
      </p>
      <div className="flex flex-wrap gap-2">
        <Link
          href="/dashboard"
          className="inline-flex h-[42px] items-center justify-center rounded-[8px] bg-brand-900 px-6 font-onest text-[16px] font-semibold text-mist hover:bg-brand-800"
        >
          Go to Dashboard
        </Link>
        {status === "rejected" ? (
          <Link
            href="/dashboard/messages?thread=support"
            className="inline-flex h-[42px] items-center justify-center rounded-[8px] border border-brand-900 px-6 font-onest text-[16px] font-semibold text-brand-900 hover:bg-brand-50"
          >
            Message Support
          </Link>
        ) : null}
      </div>
    </div>
  );
}

function ApplicationContent() {
  const profile = useBusinessProfile();
  const user = useCurrentUser();
  // Keeps the form on screen while redirecting after a successful submit,
  // instead of flashing the "already submitted" card.
  const [submitted, setSubmitted] = useState(false);

  if (profile.isPending || (user.isPending && user.fetchStatus !== "idle"))
    return <LoadingRows rows={3} rowClassName="h-[160px]" />;
  if (profile.isError)
    return (
      <ErrorState
        message={getErrorMessage(profile.error)}
        onRetry={() => profile.refetch()}
      />
    );
  if (profile.data && !submitted)
    return <AlreadySubmitted status={profile.data.status} />;

  const me = user.data;
  return (
    <ApplicationForm
      defaults={{
        ...emptyApplication,
        fullName: me ? fullName(me, "") : "",
        businessName: me?.companyName ?? "",
        businessEmail: me?.email ?? "",
      }}
      onSubmitted={() => setSubmitted(true)}
    />
  );
}

/** Business Owner Application (Figma 11753:15672), outside the dashboard shell. */
export function ApplicationPage() {
  return (
    <div className="flex min-h-screen flex-col bg-mist font-onest">
      <div className="flex min-h-[79px] items-center bg-brand-50 px-4 py-5 sm:px-10">
        {/* Figma says "Back to Training" (copy from the bookkeeper app). */}
        <Link
          href="/dashboard"
          className="flex items-center gap-[6px] font-onest text-[14px] leading-[1.2] font-light text-[#6a7282] hover:text-brand-900"
        >
          <MaskIcon src="/images/apply/back.svg" size={16} />
          Back to Dashboard
        </Link>
      </div>
      <main className="mx-auto w-full max-w-[1534px] px-4 pt-6 pb-16 sm:px-6 sm:pt-[42px] sm:pb-24">
        <ApplicationContent />
      </main>
    </div>
  );
}
