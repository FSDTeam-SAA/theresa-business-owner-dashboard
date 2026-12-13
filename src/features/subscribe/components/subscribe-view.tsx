"use client";

import { useState } from "react";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import {
  EmptyState,
  ErrorState,
  LoadingRows,
} from "@/components/shared/query-states";
import { pageBody, roundPill } from "@/features/contracts/components/styles";
import { payButton } from "@/features/payments/components/payment-styles";
import { formatCurrency } from "@/lib/format";
import { getErrorMessage } from "@/lib/http";
import type { ActiveSubscription, SubscriptionPlan } from "@/types/domain";
import { useActiveSubscriptions, usePaymentHistory, usePlans } from "../api";
import { activeLabel, durationLabel, isPlanActive } from "../utils";
import { BillingHistory } from "./billing-history";
import { SubscriptionCheckout } from "./subscription-checkout";

function PlanCard({
  plan,
  active,
  onChoose,
}: {
  plan: SubscriptionPlan;
  active: ActiveSubscription | undefined;
  onChoose: () => void;
}) {
  const titleId = `plan-${plan._id}-title`;
  return (
    <li
      aria-labelledby={titleId}
      className="flex flex-col gap-4 rounded-[12px] border-t-4 border-brand-900 bg-white p-4 shadow-[4px_4px_10px_0px_#0000001a] sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3
          id={titleId}
          className="font-onest text-[18px] leading-[1.2] font-semibold break-words text-ink"
        >
          {plan.planName}
        </h3>
        {active ? (
          <span className={`${roundPill} bg-[#e8f0eb] text-[#166534]`}>
            {activeLabel(active)}
          </span>
        ) : null}
      </div>
      <p className="font-onest text-[24px] leading-[1.2] font-semibold text-brand-900">
        {formatCurrency(plan.price)}
        <span className="ml-2 text-[14px] font-light text-[#4d5a6d]">
          {durationLabel(plan.durationDays)}
        </span>
      </p>
      {plan.features?.length ? (
        <ul className="flex list-disc flex-col gap-1 pl-5 font-onest text-[14px] leading-[1.4] font-light text-ink-400">
          {plan.features.map((feature) => (
            <li key={feature}>{feature}</li>
          ))}
        </ul>
      ) : null}
      {active ? null : (
        <button
          type="button"
          className={payButton}
          onClick={onChoose}
          aria-label={`Choose plan ${plan.planName}`}
        >
          Choose plan
        </button>
      )}
    </li>
  );
}

export function SubscribeView() {
  const plans = usePlans();
  const active = useActiveSubscriptions();
  const history = usePaymentHistory();
  const [selected, setSelected] = useState<SubscriptionPlan | null>(null);

  let list: React.ReactNode;
  if (plans.isPending) list = <LoadingRows rows={2} rowClassName="h-[220px]" />;
  else if (plans.isError)
    list = (
      <ErrorState
        message={getErrorMessage(plans.error)}
        onRetry={() => plans.refetch()}
      />
    );
  else if (!plans.data.length)
    list = (
      <EmptyState
        title="No plans are available yet"
        description="Subscription plans will appear here once they are published."
      />
    );
  else
    list = (
      <ul
        aria-label="Subscription plans"
        className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3"
      >
        {plans.data.map((plan) => (
          <PlanCard
            key={plan._id}
            plan={plan}
            active={isPlanActive(plan, active.data)}
            onChoose={() => setSelected(plan)}
          />
        ))}
      </ul>
    );

  return (
    <>
      <DashboardHeader
        title="Plans"
        subtitle="Choose a subscription plan and review your billing"
      />
      <main className={pageBody}>
        {list}
        {history.isPending ? (
          <LoadingRows rows={1} rowClassName="h-[160px]" />
        ) : history.isError ? (
          <ErrorState
            message={getErrorMessage(history.error)}
            onRetry={() => history.refetch()}
          />
        ) : (
          <BillingHistory records={history.data} plans={plans.data} />
        )}
      </main>
      <SubscriptionCheckout plan={selected} onClose={() => setSelected(null)} />
    </>
  );
}
