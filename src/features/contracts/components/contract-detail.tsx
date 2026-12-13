"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { toast } from "sonner";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { MaskIcon } from "@/components/layout/mask-icon";
import {
  EmptyState,
  ErrorState,
  LoadingRows,
} from "@/components/shared/query-states";
import { asRef, formatCents, formatDate, fullName } from "@/lib/format";
import { getErrorMessage, getErrorStatus } from "@/lib/http";
import { cn } from "@/lib/utils";
import type { Engagement } from "@/types/domain";
import {
  useCompleteEngagement,
  useDeclineEngagement,
  useEngagement,
} from "../api";
import { canDecline, contractHeaderBadge, isHttpsUrl } from "../utils";
import { DeliverablesPanel } from "@/features/project/deliverables-panel";
import { MilestonesPanel } from "@/features/project/milestones-panel";
import { ConfirmDialog } from "./confirm-dialog";
import { SignContractDialog } from "./sign-contract-dialog";
import { useSigningMode } from "@/features/docusign/api";
import {
  DocusignReturnNotice,
  DocusignSignButton,
} from "@/features/docusign/docusign-ui";
import { ContractHeaderBadge, ScopeStatusPill } from "./status-pills";
import {
  ctaLink,
  dangerOutlineButton,
  outlineButton,
  pageBody,
} from "./styles";

const ICONS = "/images/dashboard/contracts";
const SUBTITLE = "Your active marketplace engagements and project workspaces.";
const BACK = { href: "/dashboard/contracts", label: "Back to Contracts" };

const cardBox = "flex flex-col gap-5 rounded-[12px] bg-white p-5";
const cardTitle = "font-onest text-[24px] leading-[1.2] font-medium text-ink";
const divider = "border-t border-[#f2f2f2]";
const primaryAction =
  "inline-flex h-[50px] w-full items-center justify-center gap-1 rounded-[8px] bg-brand-900 px-4 py-2 font-onest text-[16px] leading-[1.2] font-normal text-mist transition-colors hover:bg-brand-800 focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 enabled:cursor-pointer sm:w-[324px]";
const secondaryAction = cn(
  outlineButton,
  "h-[50px] w-full sm:w-[156px] sm:min-w-fit",
);

export function ContractDetail({ id }: { id: string }) {
  const { data, isPending, isError, error, refetch } = useEngagement(id);

  if (isPending || isError) {
    const status = getErrorStatus(error);
    const notFound = status === 400 || status === 403 || status === 404;
    return (
      <>
        <DashboardHeader
          compact
          title="Contract"
          subtitle={SUBTITLE}
          back={BACK}
          titleClassName="font-medium"
        />
        <main className={pageBody}>
          {isPending ? (
            <LoadingRows rows={3} rowClassName="h-[240px]" />
          ) : notFound ? (
            <EmptyState
              title="Contract not found"
              description="This contract does not exist or you do not have access to it."
              action={
                <Link href="/dashboard/contracts" className={ctaLink}>
                  Back to Contracts
                </Link>
              }
            />
          ) : (
            <ErrorState
              message={getErrorMessage(error)}
              onRetry={() => refetch()}
            />
          )}
        </main>
      </>
    );
  }

  return (
    <>
      <DashboardHeader
        compact
        title={data.projectTitle || "Untitled contract"}
        titleClassName="font-medium"
        badge={<ContractHeaderBadge status={data.status} />}
        subtitle={SUBTITLE}
        back={BACK}
      />
      <main className={pageBody}>
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(320px,480px)]">
          <div className="flex min-w-0 flex-col gap-6">
            <DescriptionCard engagement={data} />
            <TermsCard engagement={data} />
            <FilesCard engagement={data} />
            {data.status === "active" || data.status === "completed" ? (
              <>
                <MilestonesPanel engagement={data} />
                <DeliverablesPanel
                  engagementId={data._id}
                  canUpload={data.status === "active"}
                />
              </>
            ) : null}
          </div>
          <div className="flex min-w-0 flex-col gap-6">
            <InfoCard engagement={data} />
            <TimelineCard engagement={data} />
          </div>
        </div>
        <DocusignReturnNotice
          engagementId={data._id}
          onSynced={() => void refetch()}
        />
        <ContractActions engagement={data} />
      </main>
    </>
  );
}

function DescriptionCard({ engagement }: { engagement: Engagement }) {
  const scope = engagement.scopeSummary ?? [];
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className={cardBox}>
      <div className="flex flex-col gap-3">
        <h2 id={headingId} className={cardTitle}>
          Project Description
        </h2>
        <p className="font-onest text-[16px] leading-[1.5] font-light whitespace-pre-line text-ink-400">
          {engagement.projectDetails || "No project description was provided."}
        </p>
      </div>
      <h3 className="font-onest text-[20px] leading-[1.2] font-normal text-[#102a2b]">
        Scope Summary
      </h3>
      {scope.length ? (
        <ul className="flex flex-col">
          {scope.map((item, index) => (
            <li
              key={`${item.title}-${index}`}
              className={cn(
                "flex flex-wrap items-end justify-between gap-2 py-4 first:pt-0 last:pb-0",
                index > 0 && divider,
              )}
            >
              <span className="min-w-0 font-onest text-[18px] leading-[1.2] font-normal break-words text-ink-400">
                {item.title}
              </span>
              <ScopeStatusPill status={item.status} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="font-onest text-[14px] font-light text-grey-200">
          No scope items have been added yet.
        </p>
      )}
    </section>
  );
}

function TermsCard({ engagement }: { engagement: Engagement }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className={cardBox}>
      <h2 id={headingId} className={cardTitle}>
        Contract Terms
      </h2>
      <div
        tabIndex={0}
        role="region"
        aria-label="Contract terms text"
        className="max-h-[320px] overflow-y-auto rounded-[8px] bg-mist p-4 font-onest text-[16px] leading-[1.5] font-light whitespace-pre-wrap text-ink-400 focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:outline-none"
      >
        {engagement.contractText?.trim() || "No contract text was provided."}
      </div>
    </section>
  );
}

function FilesCard({ engagement }: { engagement: Engagement }) {
  const files = engagement.projectFiles ?? [];
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className={cardBox}>
      <h2 id={headingId} className={cardTitle}>
        Project Files
      </h2>
      {files.length ? (
        <ul className="flex flex-col">
          {files.map((file, index) => (
            <li
              key={`${file.url}-${index}`}
              className={cn(
                "flex items-center justify-between gap-3 py-4 first:pt-0 last:pb-0",
                index > 0 && divider,
              )}
            >
              <span className="flex min-w-0 items-center gap-1">
                <MaskIcon
                  src={`${ICONS}/file.svg`}
                  size={20}
                  className="text-ink-400"
                />
                <span className="truncate font-onest text-[18px] leading-[1.2] font-normal text-ink-400">
                  {file.name || "File"}
                </span>
              </span>
              {isHttpsUrl(file.url) ? (
                <a
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 font-onest text-[12px] leading-[1.2] font-light text-muted-text underline-offset-2 hover:text-brand-900 hover:underline"
                >
                  Download
                  <span className="sr-only">
                    {" "}
                    {file.name} (opens in a new tab)
                  </span>
                </a>
              ) : (
                <span className="shrink-0 font-onest text-[12px] font-light text-grey-200">
                  Unavailable
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="font-onest text-[14px] font-light text-grey-200">
          No files have been shared on this contract yet.
        </p>
      )}
    </section>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2 py-3 font-onest text-[18px] leading-[1.2] font-normal first:pt-0 last:pb-0 [&+&]:border-t [&+&]:border-[#f2f2f2]">
      <dt className="text-[#7d7d7d]">{label}</dt>
      <dd className="text-right text-ink">{value}</dd>
    </div>
  );
}

function InfoCard({ engagement }: { engagement: Engagement }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className={cardBox}>
      <h2 id={headingId} className={cardTitle}>
        Project Info
      </h2>
      <dl className="flex flex-col">
        <InfoRow
          label="Bookkeeper"
          value={fullName(asRef(engagement.bookkeeperId), "Bookkeeper")}
        />
        <InfoRow
          label="Value"
          value={formatCents(engagement.projectValueCents, engagement.currency)}
        />
        <InfoRow
          label="Platform fee (10%)"
          value={formatCents(engagement.platformFeeCents, engagement.currency)}
        />
        <InfoRow label="Deadline" value={formatDate(engagement.deadline)} />
        <InfoRow
          label="Status"
          value={contractHeaderBadge(engagement.status).label}
        />
        {engagement.status === "cancelled" && engagement.declineReason ? (
          <InfoRow label="Reason" value={engagement.declineReason} />
        ) : null}
      </dl>
    </section>
  );
}

function TimelineCard({ engagement }: { engagement: Engagement }) {
  const items = engagement.timeline ?? [];
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className={cardBox}>
      <h2 id={headingId} className={cardTitle}>
        Timeline
      </h2>
      {items.length ? (
        <ol className="flex flex-col">
          {items.map((item, index) => {
            const last = index === items.length - 1;
            return (
              <li key={`${item.title}-${index}`} className="flex gap-3">
                <span aria-hidden="true" className="flex flex-col items-center">
                  <MaskIcon
                    src={`${ICONS}/timeline-dot.svg`}
                    size={19}
                    className={
                      item.completed ? "text-brand-900" : "text-[#b5bec0]"
                    }
                  />
                  {last ? null : (
                    <span className="-my-[5px] w-[3px] flex-1 bg-[#b5bec0]" />
                  )}
                </span>
                <div
                  className={cn("flex min-w-0 flex-col gap-2", !last && "pb-3")}
                >
                  <span className="font-onest text-[16px] leading-[1.2] font-light text-[#7d7d7d]">
                    {item.date
                      ? formatDate(item.date, "MMM d")
                      : "Date to be set"}
                  </span>
                  <span className="font-onest text-[20px] leading-[1.2] font-normal break-words text-ink">
                    {item.title}
                    {item.completed ? (
                      <span className="sr-only"> (completed)</span>
                    ) : null}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="font-onest text-[14px] font-light text-grey-200">
          Milestones appear here once the bookkeeper adds them.
        </p>
      )}
    </section>
  );
}

function ContractActions({ engagement }: { engagement: Engagement }) {
  const router = useRouter();
  const [signOpen, setSignOpen] = useState(false);
  const [declineOpen, setDeclineOpen] = useState(false);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [reason, setReason] = useState("");
  const reasonId = useId();
  const decline = useDeclineEngagement();
  const complete = useCompleteEngagement();
  const { status, _id: id } = engagement;
  const docusign = useSigningMode().data?.method === "docusign";

  const uploadIcon = <MaskIcon src={`${ICONS}/upload-cloud.svg`} size={14} />;

  let primary: React.ReactNode = null;
  if (status === "bookkeeper_signed" && docusign)
    primary = (
      <DocusignSignButton
        engagementId={id}
        label="Sign with DocuSign"
        className={primaryAction}
      />
    );
  else if (status === "bookkeeper_signed")
    primary = (
      <button
        type="button"
        className={primaryAction}
        onClick={() => setSignOpen(true)}
      >
        {uploadIcon}
        Sign to Accept
      </button>
    );
  else if (status === "contacted")
    primary = (
      <button type="button" className={primaryAction} disabled>
        {uploadIcon}
        Waiting for bookkeeper signature
      </button>
    );
  else if (status === "awaiting_payment")
    primary = (
      <Link
        href={`/dashboard/payments?engagement=${id}`}
        className={primaryAction}
      >
        Pay Platform Fee
      </Link>
    );
  else if (status === "active")
    primary = (
      <>
        <Link
          href={`/dashboard/messages?thread=${id}`}
          className={cn(secondaryAction, "sm:w-auto")}
        >
          Message Bookkeeper
        </Link>
        <button
          type="button"
          className={primaryAction}
          onClick={() => setCompleteOpen(true)}
        >
          Mark as Completed
        </button>
      </>
    );
  else if (status === "completed")
    primary = (
      <Link href={`/dashboard/reviews/${id}`} className={primaryAction}>
        Leave a Review
      </Link>
    );

  if (!primary && !canDecline(engagement)) return null;

  return (
    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
      {canDecline(engagement) ? (
        <button
          type="button"
          className={cn(dangerOutlineButton, "h-[50px] w-full sm:w-[156px]")}
          onClick={() => setDeclineOpen(true)}
        >
          Decline
        </button>
      ) : null}
      {primary}

      {status === "bookkeeper_signed" && !docusign ? (
        <SignContractDialog
          engagement={engagement}
          open={signOpen}
          onOpenChange={setSignOpen}
        />
      ) : null}

      <ConfirmDialog
        open={declineOpen}
        onOpenChange={setDeclineOpen}
        title="Decline this contract?"
        description="The contract will be cancelled and the bookkeeper notified. This cannot be undone."
        confirmLabel="Decline Contract"
        destructive
        pending={decline.isPending}
        onConfirm={() =>
          decline.mutate(
            { id, reason: reason.trim() || undefined },
            {
              onSuccess: () => {
                setDeclineOpen(false);
                setReason("");
                toast.success("Contract declined.");
              },
              onError: (error) => toast.error(getErrorMessage(error)),
            },
          )
        }
      >
        <div className="flex flex-col gap-2">
          <label
            htmlFor={reasonId}
            className="font-onest text-[14px] font-medium text-ink"
          >
            Reason <span className="font-light text-grey-200">(optional)</span>
          </label>
          <textarea
            id={reasonId}
            value={reason}
            maxLength={1000}
            rows={4}
            onChange={(event) => setReason(event.target.value)}
            className="rounded-[8px] border border-field-border p-3 font-onest text-[14px] text-ink outline-none focus-visible:border-brand-400 focus-visible:ring-2 focus-visible:ring-brand-400/30"
            placeholder="Let the bookkeeper know why"
          />
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={completeOpen}
        onOpenChange={setCompleteOpen}
        title="Mark this contract as completed?"
        description="Confirm the bookkeeper has delivered the agreed work. The contract will close and you can leave a review."
        confirmLabel="Mark as Completed"
        cancelLabel="Not yet"
        pending={complete.isPending}
        onConfirm={() =>
          complete.mutate(id, {
            onSuccess: () => {
              setCompleteOpen(false);
              toast.success("Contract marked as completed.", {
                action: {
                  label: "Leave a review",
                  onClick: () => router.push(`/dashboard/reviews/${id}`),
                },
              });
            },
            onError: (error) => toast.error(getErrorMessage(error)),
          })
        }
      />
    </div>
  );
}
