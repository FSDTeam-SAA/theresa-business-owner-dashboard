"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { Pagination } from "@/components/shared/pagination";
import {
  EmptyState,
  ErrorState,
  LoadingRows,
} from "@/components/shared/query-states";
import {
  asRef,
  contractCode,
  formatCents,
  formatDate,
  fullName,
} from "@/lib/format";
import { getErrorMessage } from "@/lib/http";
import type { Engagement } from "@/types/domain";
import { useEngagements } from "../api";
import { contractPeriod, paginate } from "../utils";
import { ContractStatusPill } from "./status-pills";
import { ctaLink, pageBody } from "./styles";

const PAGE_SIZE = 5;

const headCell =
  "h-[44px] bg-brand-50 px-6 py-3 text-center font-onest text-[12px] leading-[1.2] font-light whitespace-nowrap text-ink";
const bodyCell =
  "h-[72px] px-6 py-4 text-center font-onest text-[16px] leading-[1.2] font-light whitespace-nowrap text-muted-text";

export function ContractsView() {
  return (
    <>
      <DashboardHeader
        title="Contracts"
        subtitle="Here is your hiring activity and AI match status."
      />
      <main className={pageBody}>
        <div className="flex flex-col gap-2">
          <h2 className="font-onest text-[24px] leading-[1.2] font-medium text-brand-900">
            Contracts
          </h2>
          <p className="font-onest text-[16px] leading-[1.2] font-light text-muted-text">
            Manage and review your contracts with bookkeepers.
          </p>
        </div>
        <ContractsTable />
      </main>
    </>
  );
}

function ContractsTable() {
  const { data, isPending, isError, error, refetch } = useEngagements();
  const [page, setPage] = useState(1);

  if (isPending) return <LoadingRows rows={4} rowClassName="h-[72px]" />;
  if (isError)
    return (
      <ErrorState message={getErrorMessage(error)} onRetry={() => refetch()} />
    );
  if (!data.length)
    return (
      <EmptyState
        title="No contracts yet"
        description="Contracts appear here once you agree on a project with one of your matched bookkeepers."
        action={
          <Link href="/dashboard/matches" className={ctaLink}>
            View Matched Bookkeepers
          </Link>
        }
      />
    );

  const { items, meta } = paginate(data, page, PAGE_SIZE);

  return (
    <div className="flex flex-col gap-6">
      <div className="overflow-x-auto rounded-[12px] border border-[#e6e7e6] bg-white">
        <table className="w-full min-w-[1040px] border-collapse">
          <caption className="sr-only">
            Your contracts. Select a row to open the contract.
          </caption>
          <thead>
            <tr>
              <th scope="col" className={`${headCell} rounded-tl-[12px] text-left`}>
                Contract ID
              </th>
              <th scope="col" className={headCell}>
                Bookkeeper
              </th>
              <th scope="col" className={headCell}>
                Project / Work
              </th>
              <th scope="col" className={headCell}>
                Contract Date
              </th>
              <th scope="col" className={headCell}>
                Contract Period
              </th>
              <th scope="col" className={headCell}>
                Contract Value
              </th>
              <th scope="col" className={`${headCell} rounded-tr-[12px]`}>
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((engagement, index) => (
              <ContractRow
                key={engagement._id}
                engagement={engagement}
                last={index === items.length - 1}
              />
            ))}
          </tbody>
        </table>
      </div>
      {meta.total > PAGE_SIZE ? (
        <Pagination meta={meta} onPageChange={setPage} className="sm:px-6" />
      ) : null}
    </div>
  );
}

function ContractRow({
  engagement,
  last,
}: {
  engagement: Engagement;
  last: boolean;
}) {
  const router = useRouter();
  const href = `/dashboard/contracts/${engagement._id}`;
  const bookkeeper = asRef(engagement.bookkeeperId);
  const border = last ? "" : "border-b border-[#e6e7e6]";
  const code = contractCode(engagement._id);

  return (
    <tr
      onClick={() => router.push(href)}
      className="cursor-pointer transition-colors hover:bg-mist focus-within:bg-mist"
    >
      <td className={`${bodyCell} ${border} text-left font-normal text-[#102a2b]`}>
        <Link
          href={href}
          aria-label={`Open contract ${code}: ${engagement.projectTitle || "Untitled"}`}
          onClick={(event) => event.stopPropagation()}
          className="rounded-[4px] focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:outline-none"
        >
          {code}
        </Link>
      </td>
      <td className={`${bodyCell} ${border}`}>
        <span className="mx-auto block max-w-[180px] truncate">
          {fullName(bookkeeper, "Bookkeeper")}
        </span>
      </td>
      <td className={`${bodyCell} ${border}`}>
        <span className="mx-auto block max-w-[240px] truncate">
          {engagement.projectTitle || "Untitled project"}
        </span>
      </td>
      <td className={`${bodyCell} ${border}`}>{formatDate(engagement.createdAt)}</td>
      <td className={`${bodyCell} ${border}`}>
        {contractPeriod(engagement.createdAt, engagement.deadline)}
      </td>
      <td className={`${bodyCell} ${border}`}>
        {formatCents(engagement.projectValueCents, engagement.currency)}
      </td>
      <td className={`${bodyCell} ${border}`}>
        <ContractStatusPill status={engagement.status} />
      </td>
    </tr>
  );
}
