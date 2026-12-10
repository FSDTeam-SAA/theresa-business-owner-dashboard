"use client";

import Link from "next/link";
import { useState } from "react";
import {
  EmptyState,
  ErrorState,
  LoadingRows,
} from "@/components/shared/query-states";
import { useEngagements } from "@/features/contracts/api";
import { SignContractDialog } from "@/features/contracts/components/sign-contract-dialog";
import {
  ctaLink,
  outlineButton,
  primaryButton,
} from "@/features/contracts/components/styles";
import { canOwnerSign, signingEngagements } from "@/features/contracts/utils";
import { asRef, formatCents, formatDate, fullName, timeAgo } from "@/lib/format";
import { getErrorMessage } from "@/lib/http";
import type { Engagement } from "@/types/domain";
import { CountCard, RequestBlock } from "./request-block";

export function ContractSigningTab() {
  const { data, isPending, isError, error, refetch } = useEngagements();
  const [signing, setSigning] = useState<Engagement | null>(null);

  if (isPending) return <LoadingRows rows={2} rowClassName="h-[275px]" />;
  if (isError)
    return (
      <ErrorState message={getErrorMessage(error)} onRetry={() => refetch()} />
    );

  const contracts = signingEngagements(data);
  if (!contracts.length)
    return (
      <EmptyState
        title="No contracts waiting for signatures"
        description="When a bookkeeper sends you a contract, it appears here for review and signing."
        action={
          <Link href="/dashboard/contracts" className={ctaLink}>
            View All Contracts
          </Link>
        }
      />
    );

  return (
    <>
      <CountCard title="Contract Requests" count={contracts.length}>
        {contracts.map((engagement) => {
          const bookkeeper = asRef(engagement.bookkeeperId);
          const name = fullName(bookkeeper, "Bookkeeper");
          const signable = canOwnerSign(engagement);
          const noteId = `sign-note-${engagement._id}`;
          return (
            <RequestBlock
              key={engagement._id}
              name={name}
              photo={bookkeeper?.profilePicture}
              subtitle={`Contract sent ${timeAgo(engagement.createdAt)}`.trim()}
              rows={[
                { label: "Project", value: engagement.projectTitle || "—" },
                {
                  label: "Value",
                  value: formatCents(engagement.projectValueCents, engagement.currency),
                },
                { label: "Deadline", value: formatDate(engagement.deadline) },
              ]}
              actions={
                <>
                  <Link
                    href={`/dashboard/contracts/${engagement._id}`}
                    className={primaryButton}
                  >
                    View
                    <span className="sr-only"> contract {engagement.projectTitle}</span>
                  </Link>
                  <button
                    type="button"
                    className={outlineButton}
                    disabled={!signable}
                    aria-describedby={signable ? undefined : noteId}
                    onClick={() => setSigning(engagement)}
                  >
                    Sign
                  </button>
                  {signable ? null : (
                    <p
                      id={noteId}
                      className="text-center font-onest text-[12px] leading-[1.3] font-light text-grey-300"
                    >
                      Waiting for the bookkeeper to sign
                    </p>
                  )}
                </>
              }
            />
          );
        })}
      </CountCard>
      {signing ? (
        <SignContractDialog
          engagement={signing}
          open
          onOpenChange={(open) => !open && setSigning(null)}
        />
      ) : null}
    </>
  );
}
