"use client";

import Link from "next/link";
import { useState } from "react";
import { Pagination } from "@/components/shared/pagination";
import {
  EmptyState,
  ErrorState,
  LoadingRows,
} from "@/components/shared/query-states";
import {
  ctaLink,
  outlineButton,
  roundPill,
} from "@/features/contracts/components/styles";
import { formatCurrency, formatDate, timeAgo } from "@/lib/format";
import { getErrorMessage } from "@/lib/http";
import { cn } from "@/lib/utils";
import { useMyRequests } from "../api";
import { bookkeeperIdentity, requestStatusPill } from "../utils";
import { CountCard, RequestBlock } from "./request-block";

const LIMIT = 10;

export function MissingProfileState() {
  return (
    <EmptyState
      title="Complete your business application"
      description="Interview requests, contracts and meetings appear here once your business application is submitted."
      action={
        <Link href="/apply" className={ctaLink}>
          Start Application
        </Link>
      }
    />
  );
}

export function InterviewRequestsTab() {
  const [page, setPage] = useState(1);
  const { data, isPending, isError, error, refetch } = useMyRequests({
    page,
    limit: LIMIT,
  });

  if (isPending) return <LoadingRows rows={2} rowClassName="h-[275px]" />;
  if (isError)
    return (
      <ErrorState message={getErrorMessage(error)} onRetry={() => refetch()} />
    );
  if (data.missingProfile) return <MissingProfileState />;
  if (!data.data.length)
    return (
      <EmptyState
        title="No interview requests yet"
        description="Request an interview from one of your AI-matched bookkeepers and track the response here."
        action={
          <Link href="/dashboard/matches" className={ctaLink}>
            View Matched Bookkeepers
          </Link>
        }
      />
    );

  return (
    <>
      <CountCard title="Interview Requests" count={data.meta.total}>
        {data.data.map((request) => {
          const bookkeeper = bookkeeperIdentity(request.bookkeeperId);
          const pill = requestStatusPill(request.status);
          return (
            <RequestBlock
              key={request._id}
              name={bookkeeper.name}
              photo={bookkeeper.photo}
              subtitle={`Interview request ${timeAgo(request.createdAt)}`.trim()}
              rows={[
                { label: "Project", value: request.projectTitle || "—" },
                { label: "Value", value: formatCurrency(request.projectValue) },
                { label: "Deadline", value: formatDate(request.deadline) },
              ]}
              actions={
                <>
                  <span
                    className={cn(roundPill, "self-center px-4 py-2 text-[14px]", pill.className)}
                  >
                    <span className="sr-only">Status: </span>
                    {pill.label}
                  </span>
                  {bookkeeper.id ? (
                    <Link
                      href={`/dashboard/matches/${bookkeeper.id}`}
                      className={outlineButton}
                    >
                      View Profile
                      <span className="sr-only"> of {bookkeeper.name}</span>
                    </Link>
                  ) : null}
                </>
              }
            />
          );
        })}
      </CountCard>
      {data.meta.total > LIMIT ? (
        <Pagination meta={data.meta} onPageChange={setPage} />
      ) : null}
    </>
  );
}
