import type {
  ActiveSubscription,
  PaymentRecord,
  SubscriptionPlan,
} from "@/types/domain";
import { formatDate } from "@/lib/format";

/** Poll `GET /payment/me/active` this often after the card is confirmed. */
export const CONFIRM_POLL_MS = 2_000;
/** Stop waiting for the Stripe webhook after this long. */
export const CONFIRM_TIMEOUT_MS = 30_000;

export function durationLabel(days: number) {
  if (!days) return "One-time";
  return days === 1 ? "1 day" : `${days} days`;
}

/** "Active until Jan 05, 2027" or "Active" for one-time plans. */
export function activeLabel(item: Pick<ActiveSubscription, "expiresAt">) {
  return item.expiresAt
    ? `Active until ${formatDate(item.expiresAt)}`
    : "Active";
}

/** The active purchase for a plan (matched by id, falling back to name). */
export function isPlanActive(
  plan: SubscriptionPlan,
  active: ActiveSubscription[] | undefined,
) {
  return (
    active?.find(
      (item) =>
        item.subscribe &&
        (item.subscribe._id
          ? item.subscribe._id === plan._id
          : item.subscribe.planName === plan.planName),
    ) ?? undefined
  );
}

export function historyPlanName(
  record: PaymentRecord,
  plans: SubscriptionPlan[] | undefined,
) {
  const sub = record.subscribe;
  if (sub && typeof sub === "object") {
    const name = sub.planName ?? sub.name;
    if (name) return name;
  }
  const id = sub && typeof sub === "object" ? sub._id : sub;
  const plan = id ? plans?.find((item) => item._id === id) : undefined;
  if (plan) return plan.planName;
  if (record.paymentType === "subscription") return "Subscription";
  return record.paymentType
    ? record.paymentType.charAt(0).toUpperCase() + record.paymentType.slice(1)
    : "Payment";
}
