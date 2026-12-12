"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { Pagination } from "@/components/shared/pagination";
import {
  cardClass,
  EmptyState,
  ErrorState,
  LoadingRows,
} from "@/components/shared/query-states";
import { UserAvatar } from "@/components/shared/user-avatar";
import { asRef, formatDate, fullName } from "@/lib/format";
import { getErrorMessage } from "@/lib/http";
import { ReviewCheckins } from "./checkins";
import { cn } from "@/lib/utils";
import type { Engagement } from "@/types/domain";
import {
  useEngagementList,
  useMyRatingSummary,
  useReviewedEngagements,
} from "../api";
import { completedEngagements, REVIEWS_PAGE_SIZE } from "../utils";
import { StarDisplay } from "./stars";

export const REVIEWS_HEADER = {
  title: "Reviews",
  subtitle: "Rate the bookkeepers you have worked with.",
};

const headCell =
  "h-[44px] px-6 py-3 font-onest text-[12px] leading-[1.2] font-light text-ink";
const bodyCell = "h-[72px] px-6 py-4";
const mutedText =
  "font-onest text-[16px] leading-[1.2] font-light text-muted-text";

function StatusPill() {
  return (
    <span className="inline-flex rounded-[99px] border-[0.4px] border-[#075900] bg-[#33ff001a] px-[12.4px] py-[4.4px] font-onest text-[12px] leading-[1.2] font-light whitespace-nowrap text-[#006613]">
      Completed
    </span>
  );
}

function ReviewAction({
  engagementId,
  reviewed,
  name,
}: {
  engagementId: string;
  reviewed: boolean;
  name: string;
}) {
  const base =
    "inline-flex h-[32px] w-[144px] items-center justify-center rounded-[8px] px-4 font-onest text-[14px] leading-[1.2] font-light whitespace-nowrap";
  if (reviewed)
    return (
      <button
        type="button"
        disabled
        className={cn(base, "cursor-not-allowed bg-brand-50 text-muted-text")}
      >
        Reviewed
      </button>
    );
  return (
    <Link
      href={`/dashboard/reviews/${encodeURIComponent(engagementId)}`}
      aria-label={`Add review for ${name}`}
      className={cn(
        base,
        "bg-brand-900 text-white hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400",
      )}
    >
      Add Review
    </Link>
  );
}

function RatingSummaryCard() {
  const { data } = useMyRatingSummary();
  if (!data || data.totalReviews <= 0) return null;
  return (
    <section
      aria-label="Your rating from bookkeepers"
      className={cn(
        cardClass,
        "flex flex-wrap items-center justify-between gap-4 px-6 py-5",
      )}
    >
      <h2 className="font-onest text-[18px] leading-[1.2] font-medium text-ink">
        Your rating from bookkeepers
      </h2>
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-onest text-[24px] leading-[1.2] font-semibold text-brand-900">
          {data.averageRating.toFixed(1)}
        </span>
        <StarDisplay value={data.averageRating} />
        <span className={cn(mutedText, "text-[14px]")}>
          {data.totalReviews} {data.totalReviews === 1 ? "review" : "reviews"}
        </span>
      </div>
    </section>
  );
}

type Row = {
  id: string;
  name: string;
  avatar?: string;
  project: string;
  completed: string;
  reviewed: boolean;
};

function toRow(item: Engagement, reviewed: Set<string>): Row {
  const bookkeeper = asRef(item.bookkeeperId);
  return {
    id: item._id,
    name: fullName(bookkeeper, "Bookkeeper"),
    avatar: bookkeeper?.profilePicture,
    project: item.projectTitle || "Untitled project",
    completed: formatDate(item.completedAt ?? item.updatedAt),
    reviewed: reviewed.has(item._id),
  };
}

export function ReviewsPage() {
  const { data, isPending, isError, error, refetch } = useEngagementList();
  const reviewed = useReviewedEngagements();
  const [page, setPage] = useState(1);

  const completed = useMemo(() => completedEngagements(data), [data]);
  const total = completed.length;
  const totalPages = Math.max(1, Math.ceil(total / REVIEWS_PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const rows = completed
    .slice((current - 1) * REVIEWS_PAGE_SIZE, current * REVIEWS_PAGE_SIZE)
    .map((item) => toRow(item, reviewed));

  let body: React.ReactNode;
  if (isPending) body = <LoadingRows rows={3} rowClassName="h-[72px]" />;
  else if (isError)
    body = (
      <ErrorState message={getErrorMessage(error)} onRetry={() => refetch()} />
    );
  else if (total === 0)
    body = (
      <EmptyState
        title="No completed contracts yet"
        description="Reviews unlock when a contract is completed."
      />
    );
  else
    body = (
      <>
        {/* Desktop / tablet: Figma table */}
        <div className="hidden overflow-x-auto rounded-[12px] border border-[#e6e7e6] bg-white md:block">
          <table className="w-full min-w-[860px] border-collapse">
            <caption className="sr-only">Completed contracts to review</caption>
            <thead>
              <tr className="bg-brand-50">
                <th
                  scope="col"
                  className={cn(headCell, "rounded-tl-[12px] text-left")}
                >
                  Name
                </th>
                <th scope="col" className={cn(headCell, "text-center")}>
                  User Type
                </th>
                <th scope="col" className={cn(headCell, "text-center")}>
                  Project
                </th>
                <th scope="col" className={cn(headCell, "text-center")}>
                  Completed
                </th>
                <th scope="col" className={cn(headCell, "text-center")}>
                  Status
                </th>
                <th
                  scope="col"
                  className={cn(
                    headCell,
                    "w-[255px] rounded-tr-[12px] text-center",
                  )}
                >
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr
                  key={row.id}
                  className={cn(
                    index < rows.length - 1 && "border-b border-[#e6e7e6]",
                  )}
                >
                  <td className={bodyCell}>
                    <div className="flex items-center gap-2">
                      <UserAvatar name={row.name} src={row.avatar} size={42} />
                      <span className="max-w-[200px] truncate font-onest text-[16px] leading-[1.2] font-normal text-[#102a2b]">
                        {row.name}
                      </span>
                    </div>
                  </td>
                  <td className={cn(bodyCell, mutedText, "text-center")}>
                    Bookkeeper
                  </td>
                  <td className={cn(bodyCell, "text-center")}>
                    <span
                      title={row.project}
                      className={cn(
                        mutedText,
                        "mx-auto block max-w-[240px] truncate",
                      )}
                    >
                      {row.project}
                    </span>
                  </td>
                  <td
                    className={cn(
                      bodyCell,
                      mutedText,
                      "text-center whitespace-nowrap",
                    )}
                  >
                    {row.completed}
                  </td>
                  <td className={cn(bodyCell, "text-center")}>
                    <StatusPill />
                  </td>
                  <td className={cn(bodyCell, "text-center")}>
                    <ReviewAction
                      engagementId={row.id}
                      reviewed={row.reviewed}
                      name={row.name}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile: one card per contract */}
        <ul className="flex flex-col gap-3 md:hidden">
          {rows.map((row) => (
            <li
              key={row.id}
              className="flex flex-col gap-3 rounded-[12px] border border-[#e6e7e6] bg-white p-4"
            >
              <div className="flex items-center gap-2">
                <UserAvatar name={row.name} src={row.avatar} size={42} />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="truncate font-onest text-[16px] leading-[1.2] text-[#102a2b]">
                    {row.name}
                  </span>
                  <span className={cn(mutedText, "text-[14px]")}>
                    Bookkeeper
                  </span>
                </div>
                <StatusPill />
              </div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 font-onest text-[14px] leading-[1.3]">
                <dt className="text-ink">Project</dt>
                <dd className="truncate font-light text-muted-text">
                  {row.project}
                </dd>
                <dt className="text-ink">Completed</dt>
                <dd className="font-light text-muted-text">{row.completed}</dd>
              </dl>
              <ReviewAction
                engagementId={row.id}
                reviewed={row.reviewed}
                name={row.name}
              />
            </li>
          ))}
        </ul>

        {total > REVIEWS_PAGE_SIZE ? (
          <Pagination
            meta={{
              page: current,
              limit: REVIEWS_PAGE_SIZE,
              total,
              totalPages,
            }}
            onPageChange={setPage}
          />
        ) : null}
      </>
    );

  return (
    <>
      <DashboardHeader {...REVIEWS_HEADER} compact />
      <div className="mx-auto flex w-full max-w-[1534px] flex-col gap-6 px-4 py-[22px] sm:px-6">
        <ReviewCheckins />
        <RatingSummaryCard />
        {body}
      </div>
    </>
  );
}
