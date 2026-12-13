"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { ApplicationGate } from "@/components/shared/application-gate";
import { Pagination } from "@/components/shared/pagination";
import {
  EmptyState,
  ErrorState,
  LoadingRows,
} from "@/components/shared/query-states";
import { SearchInput } from "@/components/shared/search-input";
import { useBusinessProfile } from "@/features/account/api";
import { getErrorMessage } from "@/lib/http";
import { cn } from "@/lib/utils";
import { useMatches, useRequestedBookkeepers } from "../api";
import { matchesSubtitle, toCardModel, type MatchCardModel } from "../utils";
import {
  AiInsight,
  BookkeeperPhoto,
  MatchBadge,
  MetaRow,
  SkillTag,
  filledButtonClass,
  outlineButtonClass,
  pageBodyClass,
  panelClass,
} from "./match-ui";
import { SaveToShortlist } from "@/features/shortlist/save-button";
import {
  RequestInterviewDialog,
  type RequestTarget,
} from "./request-interview-dialog";

const PAGE_SIZE = 5;

function MatchCard({
  card,
  requested,
  onRequest,
}: {
  card: MatchCardModel;
  requested: boolean;
  onRequest: (target: RequestTarget) => void;
}) {
  return (
    <li
      className={cn(
        panelClass,
        "flex flex-col items-stretch gap-6 p-5 md:flex-row md:items-center md:gap-8",
      )}
    >
      <BookkeeperPhoto name={card.name} src={card.photo} />
      <div className="flex min-w-0 flex-1 flex-col items-stretch gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-onest text-[26px] leading-[1.2] font-semibold break-words text-ink sm:text-[36px]">
            {card.name}
          </h2>
          <MatchBadge>{card.score}% Match</MatchBadge>
        </div>
        {card.tags.length ? (
          <ul aria-label="Skills" className="flex flex-wrap items-start gap-3">
            {card.tags.map((tag) => (
              <SkillTag key={tag}>{tag}</SkillTag>
            ))}
            {card.extraTags ? <SkillTag>+{card.extraTags}</SkillTag> : null}
          </ul>
        ) : null}
        <MetaRow items={card.meta} />
        <AiInsight reasons={card.reasons} skillGaps={card.skillGaps} />
        {card.matchedOn.length ? (
          <p className="font-onest text-[13px] leading-[1.4] font-light text-muted-text">
            Matched on: {card.matchedOn.join(", ")}
          </p>
        ) : null}
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-end">
          <Link
            href={`/dashboard/matches/${encodeURIComponent(card.id)}`}
            className={filledButtonClass}
          >
            View Profile
            <span className="sr-only"> of {card.name}</span>
          </Link>
          {requested ? (
            <button type="button" disabled className={outlineButtonClass}>
              Interview Requested
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onRequest({ id: card.id, name: card.name })}
              className={outlineButtonClass}
              aria-label={`Request for interview with ${card.name}`}
            >
              Request For Interview
            </button>
          )}
          <SaveToShortlist
            id={card.id}
            name={card.name}
            className={outlineButtonClass}
          />
        </div>
      </div>
    </li>
  );
}

/** /dashboard/matches/bookkeepers — ranked, searchable, paginated matches. */
export function MatchedBookkeepers() {
  const { data: profile } = useBusinessProfile();
  const approved = profile?.status === "approved";
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [target, setTarget] = useState<RequestTarget | null>(null);

  const matches = useMatches({ page, limit: PAGE_SIZE, searchTerm }, approved);
  const unfiltered = useMatches(
    { page: 1, limit: 6 },
    approved && Boolean(searchTerm),
  );
  const { isRequested, markRequested } = useRequestedBookkeepers(approved);

  const handleSearch = useCallback((value: string) => {
    setSearchTerm(value);
    setPage(1);
  }, []);

  const total = searchTerm
    ? unfiltered.data?.meta.total
    : matches.data?.meta.total;
  const cards = (matches.data?.data ?? []).map(toCardModel);

  let body: React.ReactNode;
  if (matches.isPending) {
    body = <LoadingRows rows={3} rowClassName="h-[214px]" />;
  } else if (matches.isError) {
    body = (
      <ErrorState
        message={getErrorMessage(matches.error)}
        onRetry={() => matches.refetch()}
      />
    );
  } else if (!cards.length) {
    body = searchTerm ? (
      <EmptyState
        title="No bookkeepers found"
        description={`No matched bookkeeper fits "${searchTerm}". Try a name, city, state or industry.`}
      />
    ) : (
      <EmptyState
        title="No matched bookkeepers yet"
        description="New matches appear here as approved bookkeepers join the marketplace."
      />
    );
  } else {
    body = (
      <ul
        aria-label="Matched bookkeepers"
        aria-busy={matches.isPlaceholderData}
        className={cn(
          "flex flex-col gap-6 transition-opacity",
          matches.isPlaceholderData && "opacity-60",
        )}
      >
        {cards.map((card) => (
          <MatchCard
            key={card.id}
            card={card}
            requested={isRequested(card.id)}
            onRequest={setTarget}
          />
        ))}
      </ul>
    );
  }

  return (
    <>
      <DashboardHeader
        title="AI Matched Bookkeepers"
        subtitle={matchesSubtitle(total)}
        compact
      />
      <div className={pageBodyClass}>
        <ApplicationGate>
          <div className="flex flex-col gap-10">
            <div className="flex flex-col gap-6">
              <SearchInput
                value={searchTerm}
                onChange={handleSearch}
                placeholder="Search by name, rate, score..."
                label="Search matched bookkeepers"
              />
              {body}
            </div>
            {matches.data && matches.data.meta.total > 0 ? (
              <Pagination meta={matches.data.meta} onPageChange={setPage} />
            ) : null}
          </div>
        </ApplicationGate>
      </div>
      <RequestInterviewDialog
        target={target}
        onClose={() => setTarget(null)}
        onRequested={markRequested}
      />
    </>
  );
}
