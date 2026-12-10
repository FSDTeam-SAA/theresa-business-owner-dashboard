import type { Engagement, Id } from "@/types/domain";

/** Poll `GET /engagement` this often while a paid contract activates. */
export const ACTIVATION_POLL_MS = 3_000;
/** Give the Stripe webhook this long before showing a "taking longer" note. */
export const ACTIVATION_TIMEOUT_MS = 60_000;

/** Engagement id → time (ms) the payment was confirmed on this page. */
export type ActivationTracking = Record<Id, number>;

export type ActivationState = "idle" | "activating" | "active" | "timeout";

export function activationState(
  engagement: Pick<Engagement, "_id" | "status">,
  tracking: ActivationTracking,
  expired: Record<Id, boolean>,
): ActivationState {
  if (!(engagement._id in tracking)) return "idle";
  if (engagement.status === "active" || engagement.status === "completed")
    return "active";
  return expired[engagement._id] ? "timeout" : "activating";
}

/**
 * Refetch interval for the engagements query: poll only while a tracked
 * contract is not yet active and its 60 s window is still open.
 */
export function activationPollInterval(
  tracking: ActivationTracking,
  engagements: Pick<Engagement, "_id" | "status">[] | undefined,
  now: number,
): number | false {
  const waiting = Object.entries(tracking).some(([id, startedAt]) => {
    if (now - startedAt >= ACTIVATION_TIMEOUT_MS) return false;
    const engagement = engagements?.find((item) => item._id === id);
    return !engagement || engagement.status === "awaiting_payment";
  });
  return waiting ? ACTIVATION_POLL_MS : false;
}

export type StripeReturn = {
  outcome: "success" | "failed";
  engagementId: string | null;
};

/**
 * Reads Stripe's redirect return (`?payment_intent_client_secret=…&
 * redirect_status=…`). `null` when the page was not opened by Stripe.
 */
export function parseStripeReturn(params: URLSearchParams): StripeReturn | null {
  const status = params.get("redirect_status");
  if (!status || !params.get("payment_intent_client_secret")) return null;
  const engagementId = params.get("engagement");
  return {
    outcome: status === "succeeded" || status === "processing" ? "success" : "failed",
    engagementId: engagementId && /^[a-f\d]{24}$/i.test(engagementId) ? engagementId : null,
  };
}

/** The page URL to keep after a Stripe return (drops Stripe's params). */
export function cleanPaymentsUrl(engagementId: string | null) {
  return engagementId
    ? `/dashboard/payments?engagement=${engagementId}`
    : "/dashboard/payments";
}
