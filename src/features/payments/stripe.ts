import { loadStripe, type Stripe } from "@stripe/stripe-js";

const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;

/** True when the build has a Stripe publishable key. */
export const stripeConfigured = Boolean(publishableKey);

let stripePromise: Promise<Stripe | null> | null | undefined;

/** Loads Stripe.js once, on first use; `null` without a publishable key. */
export function getStripe() {
  if (stripePromise === undefined)
    stripePromise = publishableKey ? loadStripe(publishableKey) : null;
  return stripePromise;
}
