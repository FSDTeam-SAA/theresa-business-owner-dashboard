"use client";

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
import { SearchInput } from "@/components/shared/search-input";
import { UserAvatar } from "@/components/shared/user-avatar";
import { useBusinessProfile } from "@/features/account/api";
import { getErrorMessage } from "@/lib/http";
import { useMatches } from "../api";
import { matchesSubtitle, toCardModel } from "../utils";
import {
  MatchBadge,
  filledButtonClass,
  pageBodyClass,
  panelClass,
} from "./match-ui";

const SUMMARY_PARAMS = { page: 1, limit: 6 };

/** /dashboard/matches — the business's single matching "project". */
export function MatchesOverview() {
  const { data: profile } = useBusinessProfile();
  const approved = profile?.status === "approved";
  const matches = useMatches(SUMMARY_PARAMS, approved);
  const [search, setSearch] = useState("");

  const businessName = profile?.businessName?.trim() || "Your business";
  const total = matches.data?.meta.total;
  const visible =
    !search || businessName.toLowerCase().includes(search.toLowerCase());
  const top = (matches.data?.data ?? []).map(toCardModel);

  let body: React.ReactNode;
  if (matches.isPending) {
    body = <LoadingRows rows={1} rowClassName="h-[176px]" />;
  } else if (matches.isError) {
    body = (
      <ErrorState
        message={getErrorMessage(matches.error)}
        onRetry={() => matches.refetch()}
      />
    );
  } else if (!total) {
    body = (
      <EmptyState
        title="No matched bookkeepers yet"
        description="Our AI ranks vetted bookkeepers against your application. New matches appear here as approved bookkeepers join the marketplace."
      />
    );
  } else if (!visible) {
    body = (
      <EmptyState
        title="No projects found"
        description={`No project matches "${search}".`}
      />
    );
  } else {
    body = (
      <article
        className={`${panelClass} flex flex-col items-stretch gap-6 p-5 md:flex-row md:items-center md:gap-8`}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-onest text-[26px] leading-[1.2] font-semibold break-words text-ink sm:text-[36px]">
              {businessName}
            </h2>
            <MatchBadge>Matched</MatchBadge>
          </div>
          <p className="flex items-center gap-1 font-onest text-[16px] leading-[1.5] font-light text-[#6a6a6a] sm:text-[18px]">
            <Image
              src="/images/dashboard/common/dot.svg"
              width={16}
              height={16}
              alt=""
            />
            Matched Bookkeepers : {total}
          </p>
          <ul
            aria-label="Top matched bookkeepers"
            className="flex items-center"
          >
            {top.map((card) => (
              <li key={card.id} className="-ml-3 first:ml-0">
                <UserAvatar
                  name={card.name}
                  src={card.photo}
                  size={42}
                  className="ring-2 ring-white"
                />
              </li>
            ))}
          </ul>
        </div>
        <Link
          href="/dashboard/matches/bookkeepers"
          className={filledButtonClass}
        >
          View Bookkeepers
        </Link>
      </article>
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
          <div className="flex flex-col gap-6">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search by project name"
              label="Search by project name"
            />
            {body}
          </div>
        </ApplicationGate>
      </div>
    </>
  );
}
