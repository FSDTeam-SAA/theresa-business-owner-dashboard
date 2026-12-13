"use client";

import { SaveToShortlist } from "@/features/shortlist/save-button";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { ApplicationGate } from "@/components/shared/application-gate";
import {
  EmptyState,
  ErrorState,
  LoadingRows,
} from "@/components/shared/query-states";
import { getErrorMessage, getErrorStatus } from "@/lib/http";
import { refId } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Bookkeeper, Id } from "@/types/domain";
import {
  useBookkeeper,
  useBookkeeperReviews,
  useCachedMatchInfo,
  useMyEngagements,
  useRequestedBookkeepers,
} from "../api";
import {
  bookkeeperName,
  bookkeeperPhoto,
  bookkeeperSkills,
  clampScore,
  clean,
  displayScore,
  findActiveEngagement,
  formatLocation,
  matchesSubtitle,
  metaItems,
  reviewMonth,
  reviewerLine,
  safeHttpsUrl,
} from "../utils";
import {
  AiInsight,
  BookkeeperPhoto,
  MatchBadge,
  MetaRow,
  SkillTag,
  StarRating,
  filledButtonClass,
  outlineButtonClass,
  pageBodyClass,
  panelClass,
} from "./match-ui";
import {
  RequestInterviewDialog,
  type RequestTarget,
} from "./request-interview-dialog";

const LIST_HREF = "/dashboard/matches/bookkeepers";
const REDACTED = "Shared after contract activation";

const sectionClass = "flex flex-col gap-5 rounded-[12px] bg-white p-5";
const sectionTitleClass =
  "font-onest text-[22px] leading-[1.2] font-medium text-ink sm:text-[24px]";
const dividerList = "flex flex-col divide-y divide-[#f2f2f2]";

function Section({
  title,
  children,
  aside,
}: {
  title: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <section className={sectionClass} aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className={sectionTitleClass}>{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function EmptyLine({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-onest text-[16px] leading-[1.2] font-light text-grey-200">
      {children}
    </p>
  );
}

function InfoItem({
  label,
  value,
  redacted,
  className,
}: {
  label: string;
  value?: string;
  redacted?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)}>
      <dt className="font-onest text-[16px] leading-[1.2] text-ink">{label}</dt>
      <dd
        className={cn(
          "font-onest text-[16px] leading-[1.2] font-light break-words",
          value ? "text-ink-400" : "text-grey-200",
          !value && redacted && "italic",
        )}
      >
        {value || (redacted ? REDACTED : "Not provided")}
      </dd>
    </div>
  );
}

function ProfileCard({
  bookkeeper,
  score,
  onRequest,
  requested,
  engagementId,
}: {
  bookkeeper: Bookkeeper;
  score?: number;
  onRequest: (target: RequestTarget) => void;
  requested: boolean;
  engagementId?: Id;
}) {
  const name = bookkeeperName(bookkeeper);
  const headline = [bookkeeper.professionalTitle, bookkeeper.profileTagline]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" · ");
  const icon = (
    <Image
      src="/images/dashboard/matches/message.svg"
      width={24}
      height={24}
      alt=""
    />
  );

  let action: React.ReactNode;
  if (engagementId) {
    action = (
      <Link
        href={`/dashboard/messages?thread=${encodeURIComponent(engagementId)}`}
        className={filledButtonClass}
      >
        Send Message
        {icon}
      </Link>
    );
  } else if (requested) {
    action = (
      <button type="button" disabled className={outlineButtonClass}>
        Interview Requested
      </button>
    );
  } else {
    action = (
      <button
        type="button"
        onClick={() => onRequest({ id: bookkeeper._id, name })}
        className={filledButtonClass}
        aria-describedby="candidate-message-help"
      >
        Request Interview
        {icon}
      </button>
    );
  }

  return (
    <section
      aria-label="Candidate profile"
      className={cn(
        panelClass,
        "flex flex-col items-stretch gap-6 p-5 sm:p-8 md:flex-row md:items-center md:gap-8",
      )}
    >
      <BookkeeperPhoto name={name} src={bookkeeperPhoto(bookkeeper)} />
      <div className="flex min-w-0 flex-1 flex-col items-stretch gap-6 lg:flex-row lg:items-end lg:gap-8">
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-onest text-[26px] leading-[1.2] font-semibold break-words text-ink sm:text-[36px]">
              {name}
            </h2>
            {typeof score === "number" ? (
              <MatchBadge>{clampScore(score)}% Match</MatchBadge>
            ) : null}
          </div>
          <div className="flex flex-col gap-3">
            {headline ? (
              <p className="font-onest text-[18px] leading-[1.5] font-light text-ink sm:text-[20px]">
                {headline}
              </p>
            ) : null}
            <MetaRow items={metaItems(bookkeeper)} />
            {bookkeeper.availability?.trim() ? (
              <p
                className="font-onest text-[18px] leading-[1.2] text-[#059669]"
                title={bookkeeper.availability}
              >
                Available Now
              </p>
            ) : null}
          </div>
        </div>
        <div className="flex flex-col items-stretch gap-2 sm:items-end">
          {action}
          <SaveToShortlist
            id={bookkeeper._id}
            name={name}
            className={outlineButtonClass}
          />
          {!engagementId ? (
            <p
              id="candidate-message-help"
              className="max-w-[280px] font-onest text-[13px] leading-[1.4] font-light text-muted-text sm:text-right"
            >
              Messaging unlocks once a contract is signed and paid.
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function ReviewsSection({ userId }: { userId: Id }) {
  const reviews = useBookkeeperReviews(userId || undefined);

  if (!userId) return null;
  if (reviews.isPending)
    return <LoadingRows rows={1} rowClassName="h-[208px]" />;
  if (reviews.isError)
    return (
      <ErrorState
        message={getErrorMessage(reviews.error)}
        onRetry={() => reviews.refetch()}
      />
    );

  const list = reviews.data.data;
  const summary = reviews.data.meta;
  const summaryText =
    summary && summary.totalReviews > 0
      ? `${summary.averageRating.toFixed(1)} average · ${summary.totalReviews} review${summary.totalReviews === 1 ? "" : "s"}`
      : undefined;

  return (
    <section aria-label="Reviews" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className={sectionTitleClass}>Reviews</h2>
        {summaryText ? (
          <p className="font-onest text-[16px] leading-[1.2] font-light text-[#6a6a6a]">
            {summaryText}
          </p>
        ) : null}
      </div>
      {list.length ? (
        <ul className="grid gap-4 md:grid-cols-2">
          {list.map((review) => {
            const by = reviewerLine(review);
            return (
              <li
                key={review._id}
                className="flex flex-col gap-4 rounded-[8px] bg-white px-5 py-4 drop-shadow-[4px_6px_4px_#0000001f] sm:px-8"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-[11px]">
                    <span className="font-onest text-[32px] leading-[1.2] font-semibold text-[#1e1e1e]">
                      {review.rating.toFixed(1)}
                    </span>
                    <StarRating rating={review.rating} />
                  </div>
                  <time
                    dateTime={review.createdAt}
                    className="font-onest text-[16px] leading-[1.2] font-light text-[#6a6a6a]"
                  >
                    {reviewMonth(review.createdAt)}
                  </time>
                </div>
                <blockquote className="flex flex-col gap-[19px] font-onest">
                  {review.comment?.trim() ? (
                    <p className="text-[18px] leading-[1.5] break-words text-ink">
                      &ldquo;{review.comment.trim()}&rdquo;
                    </p>
                  ) : null}
                  {by ? (
                    <footer className="text-[16px] leading-[1.2] text-[#6a6a6a]">
                      {by}
                    </footer>
                  ) : null}
                </blockquote>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className={sectionClass}>
          <EmptyLine>No reviews yet.</EmptyLine>
        </div>
      )}
    </section>
  );
}

function CandidateDetails({
  bookkeeper,
  score,
  reasons,
  skillGaps,
}: {
  bookkeeper: Bookkeeper;
  score?: number;
  reasons: string[];
  skillGaps: string[];
}) {
  const userId = refId(bookkeeper.userId);
  const [target, setTarget] = useState<RequestTarget | null>(null);
  const { isRequested, markRequested } = useRequestedBookkeepers();
  const engagements = useMyEngagements();
  const engagement = findActiveEngagement(engagements.data, userId);
  const skills = bookkeeperSkills(bookkeeper);
  const certifications = bookkeeper.certifications ?? [];
  const portfolio = bookkeeper.portfolio ?? [];

  return (
    <div className="flex flex-col gap-6">
      <ProfileCard
        bookkeeper={bookkeeper}
        score={score}
        onRequest={setTarget}
        requested={isRequested(bookkeeper._id)}
        engagementId={engagement?._id}
      />

      {reasons.length || skillGaps.length ? (
        <Section title="Why this match">
          <AiInsight reasons={reasons} skillGaps={skillGaps} />
        </Section>
      ) : null}

      <Section title="Personal Information">
        <dl className="grid gap-4 sm:grid-cols-2">
          <InfoItem label="Full Name" value={bookkeeperName(bookkeeper)} />
          <InfoItem label="Email" value={bookkeeper.email} redacted />
          <InfoItem label="Location" value={formatLocation(bookkeeper)} />
          <InfoItem label="Phone" value={bookkeeper.phoneNumber} redacted />
          <InfoItem
            label="Professional Bio"
            value={bookkeeper.professionalBio?.trim()}
            className="sm:col-span-2"
          />
        </dl>
      </Section>

      <Section title="Skills & Appreciation">
        {skills.length ? (
          <ul className="flex flex-wrap items-start gap-3">
            {skills.map((skill) => (
              <SkillTag key={skill}>{skill}</SkillTag>
            ))}
          </ul>
        ) : (
          <EmptyLine>No skills listed yet.</EmptyLine>
        )}
      </Section>

      <Section title="Certificates">
        {certifications.length ? (
          <ul className={dividerList}>
            {certifications.map((cert, index) => {
              const doc = safeHttpsUrl(cert.documentUrl);
              return (
                <li
                  key={cert._id ?? `${cert.title}-${index}`}
                  className="flex items-center gap-2 py-4 first:pt-0 last:pb-0"
                >
                  <Image
                    src="/images/dashboard/matches/certificate-check.svg"
                    width={20}
                    height={20}
                    alt=""
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-[2px] font-onest leading-[1.2]">
                    <p className="text-[18px] font-medium break-words text-ink sm:text-[20px]">
                      {cert.title}
                    </p>
                    {cert.issuer ? (
                      <p className="text-[16px] font-light text-[#6a6a6a]">
                        {cert.issuer}
                      </p>
                    ) : null}
                    {doc ? (
                      <a
                        href={doc}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-fit text-[14px] font-light text-brand-800 underline-offset-2 hover:underline"
                      >
                        View certificate
                        <span className="sr-only">
                          {" "}
                          {cert.title} (opens in a new tab)
                        </span>
                      </a>
                    ) : null}
                  </div>
                  {cert.year ? (
                    <p className="shrink-0 font-onest text-[18px] leading-[1.2] text-ink sm:text-[20px]">
                      {cert.year}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyLine>No certificates listed yet.</EmptyLine>
        )}
      </Section>

      <Section title="Portfolio">
        {portfolio.length ? (
          <ul className={dividerList}>
            {portfolio.map((item, index) => {
              const file = safeHttpsUrl(item.fileUrl);
              return (
                <li
                  key={item._id ?? `${item.title}-${index}`}
                  className="flex flex-wrap items-center gap-2 py-4 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-[200px] flex-1 items-center gap-2">
                    <Image
                      src="/images/dashboard/matches/portfolio-file.svg"
                      width={20}
                      height={20}
                      alt=""
                    />
                    <div className="flex min-w-0 flex-1 flex-col gap-[2px] font-onest leading-[1.2]">
                      <p className="text-[18px] font-medium break-words text-ink sm:text-[20px]">
                        {item.title}
                      </p>
                      {item.description ? (
                        <p className="text-[16px] font-light break-words text-[#6a6a6a]">
                          {item.description}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="ml-7 flex shrink-0 items-center gap-1 sm:ml-0">
                    {item.department ? (
                      <span className="rounded-[8px] bg-brand-50 px-4 py-2 font-onest text-[12px] leading-[1.2] font-light text-[#6a6a6a]">
                        {item.department}
                      </span>
                    ) : null}
                    {file ? (
                      <a
                        href={file}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-[8px] border-[0.5px] border-brand-900 px-4 py-2 font-onest text-[12px] leading-[1.2] font-light text-brand-900 hover:bg-brand-50"
                      >
                        View File
                        <span className="sr-only">
                          {" "}
                          {item.title} (opens in a new tab)
                        </span>
                      </a>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyLine>No portfolio items yet.</EmptyLine>
        )}
      </Section>

      <ReviewsSection userId={userId} />

      <RequestInterviewDialog
        target={target}
        onClose={() => setTarget(null)}
        onRequested={markRequested}
      />
    </div>
  );
}

function CandidateBody({ id }: { id: Id }) {
  const bookkeeper = useBookkeeper(id);
  const { match } = useCachedMatchInfo(id);

  if (bookkeeper.isPending)
    return <LoadingRows rows={3} rowClassName="h-[214px]" />;
  if (bookkeeper.isError) {
    const status = getErrorStatus(bookkeeper.error);
    if (status === 404 || status === 400)
      return (
        <EmptyState
          title="Bookkeeper not found"
          description="This profile may have been removed or is no longer available."
          action={
            <Link href={LIST_HREF} className={filledButtonClass}>
              Back to matched bookkeepers
            </Link>
          }
        />
      );
    return (
      <ErrorState
        message={getErrorMessage(bookkeeper.error)}
        onRetry={() => bookkeeper.refetch()}
      />
    );
  }
  return (
    <CandidateDetails
      bookkeeper={bookkeeper.data}
      score={displayScore(match)}
      reasons={clean(match?.ai?.reasons ?? [])}
      skillGaps={clean(match?.ai?.skillGaps ?? [])}
    />
  );
}

/** /dashboard/matches/[id] — "View Candidate". */
export function CandidateProfile({ id }: { id: Id }) {
  const { total } = useCachedMatchInfo(id);
  return (
    <>
      <DashboardHeader
        title="View Candidate"
        subtitle={matchesSubtitle(total)}
        back={{ href: LIST_HREF, label: "Back to matched bookkeepers" }}
        compact
      />
      <div className={pageBodyClass}>
        <ApplicationGate>
          <CandidateBody id={id} />
        </ApplicationGate>
      </div>
    </>
  );
}
