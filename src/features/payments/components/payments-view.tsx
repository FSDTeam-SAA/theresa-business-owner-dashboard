"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import {
  EmptyState,
  ErrorState,
  LoadingRows,
} from "@/components/shared/query-states";
import { useEngagements } from "@/features/contracts/api";
import { ctaLink, pageBody } from "@/features/contracts/components/styles";
import { paidEngagements } from "@/features/contracts/utils";
import { getErrorMessage } from "@/lib/http";
import {
  ACTIVATION_TIMEOUT_MS,
  activationPollInterval,
  activationState,
  cleanPaymentsUrl,
  parseStripeReturn,
  type ActivationTracking,
} from "../utils";
import { PaymentCard } from "./payment-card";
import { PaymentHistory } from "./payment-history";

export function PaymentsView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const highlightId = searchParams.get("engagement");
  const [stripeReturn] = useState(() =>
    parseStripeReturn(new URLSearchParams(searchParams.toString())),
  );
  // Payments confirmed on this page (or by Stripe's redirect) → start time.
  const [tracking, setTracking] = useState<ActivationTracking>(() =>
    stripeReturn?.outcome === "success" && stripeReturn.engagementId
      ? { [stripeReturn.engagementId]: Date.now() }
      : {},
  );
  const [expired, setExpired] = useState<Record<string, boolean>>({});

  const { data, isPending, isError, error, refetch } = useEngagements({
    refetchInterval: (list) =>
      activationPollInterval(tracking, list, Date.now()),
  });

  // Stripe redirect return: announce the outcome once, then drop its params.
  const handledReturn = useRef(false);
  useEffect(() => {
    if (!stripeReturn || handledReturn.current) return;
    handledReturn.current = true;
    if (stripeReturn.outcome === "success")
      toast.success("Payment received. Activating your contract…");
    else toast.error("Your payment was not completed. Please try again.");
    router.replace(cleanPaymentsUrl(stripeReturn.engagementId), {
      scroll: false,
    });
  }, [stripeReturn, router]);

  // Stop waiting on the webhook after 60 s and say so.
  useEffect(() => {
    const timers = Object.entries(tracking).map(([id, startedAt]) =>
      setTimeout(
        () => setExpired((prev) => ({ ...prev, [id]: true })),
        Math.max(0, startedAt + ACTIVATION_TIMEOUT_MS - Date.now()),
      ),
    );
    return () => timers.forEach(clearTimeout);
  }, [tracking]);

  // `?engagement=<id>`: bring that contract into view once it is loaded.
  const cardRefs = useRef(new Map<string, HTMLLIElement>());
  const scrolledFor = useRef<string | null>(null);
  useEffect(() => {
    if (!highlightId || !data || scrolledFor.current === highlightId) return;
    const node = cardRefs.current.get(highlightId);
    if (!node) return;
    scrolledFor.current = highlightId;
    node.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [highlightId, data]);

  /** Start (or restart) waiting for the webhook to activate a contract. */
  function track(id: string) {
    setTracking((prev) => ({ ...prev, [id]: Date.now() }));
    setExpired((prev) => ({ ...prev, [id]: false }));
    void refetch();
  }

  let content: React.ReactNode;
  if (isPending) content = <LoadingRows rows={2} rowClassName="h-[300px]" />;
  else if (isError)
    content = (
      <ErrorState message={getErrorMessage(error)} onRetry={() => refetch()} />
    );
  else {
    const payable = data.filter(
      (item) =>
        item._id in tracking ||
        (item.status === "awaiting_payment" && item.paymentStatus !== "paid"),
    );
    content = (
      <>
        {payable.length ? (
          <ul className="flex flex-col gap-6" aria-label="Contracts awaiting payment">
            {payable.map((engagement) => (
              <PaymentCard
                key={engagement._id}
                ref={(node) => {
                  if (node) cardRefs.current.set(engagement._id, node);
                  else cardRefs.current.delete(engagement._id);
                }}
                engagement={engagement}
                highlighted={engagement._id === highlightId}
                activation={activationState(engagement, tracking, expired)}
                onPaid={() => track(engagement._id)}
                onRefresh={() => track(engagement._id)}
              />
            ))}
          </ul>
        ) : (
          <EmptyState
            title="No contracts are waiting for payment"
            description="Once you and your bookkeeper both sign a contract, pay the 10% platform fee here to activate it."
            action={
              <Link href="/dashboard/contracts" className={ctaLink}>
                View Contracts
              </Link>
            }
          />
        )}
        <PaymentHistory engagements={paidEngagements(data)} />
      </>
    );
  }

  return (
    <>
      <DashboardHeader title="Payments" subtitle="Pay to start the contract" />
      <main className={pageBody}>{content}</main>
    </>
  );
}
