"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { MaskIcon } from "@/components/layout/mask-icon";
import { Pagination } from "@/components/shared/pagination";
import {
  EmptyState,
  ErrorState,
  LoadingRows,
} from "@/components/shared/query-states";
import { ConfirmDialog } from "@/features/contracts/components/confirm-dialog";
import { ctaLink } from "@/features/contracts/components/styles";
import { isHttpsUrl } from "@/features/contracts/utils";
import { asRef, formatDate } from "@/lib/format";
import { getErrorMessage } from "@/lib/http";
import { cn } from "@/lib/utils";
import type { MeetingSchedule } from "@/types/domain";
import { useMyMeetings, useUpdateMeetingStatus } from "../api";
import {
  bookkeeperIdentity,
  canChangeMeetingStatus,
  meetingStatusMeta,
} from "../utils";
import { MissingProfileState } from "./interview-requests-tab";

const ICONS = "/images/dashboard/requests";
const LIMIT = 10;

type PendingChange = {
  meeting: MeetingSchedule;
  status: "completed" | "cancelled";
};

const label = "font-onest text-[14px] leading-[1.2] font-light text-muted-text";
const value = "font-onest text-[16px] leading-[1.2] font-normal text-brand-800";
const joinClass =
  "inline-flex h-[40px] w-fit items-center justify-center gap-2 rounded-[4px] bg-brand-800 p-3 font-onest text-[14px] leading-[1.2] font-medium text-brand-50 drop-shadow-[0px_4px_3px_#0000001a] transition-colors hover:bg-brand-900 focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 focus-visible:outline-none";
const textAction =
  "cursor-pointer rounded-[4px] px-1 font-onest text-[14px] leading-[1.2] font-light underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50";

export function MeetingsTab() {
  const [page, setPage] = useState(1);
  const [change, setChange] = useState<PendingChange | null>(null);
  const update = useUpdateMeetingStatus();
  const { data, isPending, isError, error, refetch } = useMyMeetings({
    page,
    limit: LIMIT,
  });

  if (isPending) return <LoadingRows rows={2} rowClassName="h-[248px]" />;
  if (isError)
    return (
      <ErrorState message={getErrorMessage(error)} onRetry={() => refetch()} />
    );
  if (data.missingProfile) return <MissingProfileState />;
  if (!data.data.length)
    return (
      <EmptyState
        title="No meetings scheduled yet"
        description="When a bookkeeper accepts your interview request and schedules a call, the meeting link appears here."
        action={
          <Link href="/dashboard/requests?tab=requests" className={ctaLink}>
            View Interview Requests
          </Link>
        }
      />
    );

  const completing = change?.status === "completed";

  return (
    <>
      <ul className="flex flex-col gap-6" aria-label="Meetings">
        {data.data.map((meeting) => (
          <MeetingCard
            key={meeting._id}
            meeting={meeting}
            onChange={(status) => setChange({ meeting, status })}
          />
        ))}
      </ul>
      {data.meta.total > LIMIT ? (
        <Pagination meta={data.meta} onPageChange={setPage} />
      ) : null}
      <ConfirmDialog
        open={Boolean(change)}
        onOpenChange={(open) => !open && setChange(null)}
        title={completing ? "Mark this meeting as completed?" : "Cancel this meeting?"}
        description={
          completing
            ? "Confirm the interview took place. The meeting will move to completed."
            : "The bookkeeper will see the meeting as cancelled. This cannot be undone."
        }
        confirmLabel={completing ? "Mark as Completed" : "Cancel Meeting"}
        destructive={!completing}
        pending={update.isPending}
        onConfirm={() => {
          if (!change) return;
          update.mutate(
            { id: change.meeting._id, status: change.status },
            {
              onSuccess: () => {
                setChange(null);
                toast.success(
                  completing ? "Meeting marked as completed." : "Meeting cancelled.",
                );
              },
              onError: (err) => toast.error(getErrorMessage(err)),
            },
          );
        }}
      />
    </>
  );
}

function MeetingCard({
  meeting,
  onChange,
}: {
  meeting: MeetingSchedule;
  onChange: (status: "completed" | "cancelled") => void;
}) {
  const status = meetingStatusMeta(meeting.status);
  const bookkeeper = bookkeeperIdentity(meeting.bookkeeperId);
  const title = asRef(meeting.requestId)?.projectTitle || "Interview";
  const joinable = isHttpsUrl(meeting.meetingLink) && meeting.status !== "cancelled";
  const editable = canChangeMeetingStatus(meeting);

  return (
    <li className="flex flex-col gap-8 rounded-[12px] bg-white p-5">
      <div className="flex flex-col gap-4">
        <p className={cn("flex items-center gap-1.5 font-onest text-[14px] leading-[1.2] font-medium", status.className)}>
          <MaskIcon src={`${ICONS}/status-dot.svg`} size={13} />
          {status.label}
        </p>
        <h3 className="font-onest text-[20px] leading-[1.2] font-medium break-words text-ink">
          {title}
        </h3>
        <dl className="flex flex-wrap items-start gap-x-9 gap-y-4">
          <div className="flex min-w-[106px] flex-col gap-2.5">
            <dt className={label}>Bookkeeper</dt>
            <dd className={value}>{bookkeeper.name}</dd>
          </div>
          <div className="flex min-w-[121px] flex-col gap-2.5">
            <dt className={label}>Meeting Date</dt>
            <dd className={cn(value, "flex items-center gap-2")}>
              <MaskIcon src={`${ICONS}/calendar-plus.svg`} size={16} />
              {formatDate(meeting.date)}
            </dd>
          </div>
          <div className="flex flex-col gap-2.5">
            <dt className={label}>Meeting Time</dt>
            <dd className={cn(value, "flex items-center gap-1")}>
              <MaskIcon src={`${ICONS}/clock.svg`} size={16} />
              {meeting.time || "—"}
            </dd>
          </div>
          <div className="flex w-full min-w-0 flex-col gap-2.5">
            <dt className={label}>Meeting Link</dt>
            <dd className={cn(value, "flex min-w-0 items-center gap-1")}>
              <MaskIcon src={`${ICONS}/link.svg`} size={16} />
              <span className="max-w-[min(100%,420px)] truncate" title={meeting.meetingLink}>
                {meeting.meetingLink || "Not shared yet"}
              </span>
            </dd>
          </div>
          {meeting.meetingNote ? (
            <div className="flex w-full flex-col gap-2.5">
              <dt className={label}>Note</dt>
              <dd className="font-onest text-[16px] leading-[1.5] font-light whitespace-pre-line text-ink-400">
                {meeting.meetingNote}
              </dd>
            </div>
          ) : null}
        </dl>
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        {joinable ? (
          <a
            href={meeting.meetingLink}
            target="_blank"
            rel="noopener noreferrer"
            className={joinClass}
          >
            <MaskIcon src={`${ICONS}/video-recorder.svg`} size={24} />
            Join The Meeting
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : (
          <button type="button" disabled className={cn(joinClass, "cursor-not-allowed opacity-50")}>
            <MaskIcon src={`${ICONS}/video-recorder.svg`} size={24} />
            Join The Meeting
          </button>
        )}
        {editable ? (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className={cn(textAction, "text-brand-800")}
              onClick={() => onChange("completed")}
            >
              Mark as completed
            </button>
            <button
              type="button"
              className={cn(textAction, "text-[#dc2626]")}
              onClick={() => onChange("cancelled")}
            >
              Cancel meeting
            </button>
          </div>
        ) : null}
      </div>
    </li>
  );
}
