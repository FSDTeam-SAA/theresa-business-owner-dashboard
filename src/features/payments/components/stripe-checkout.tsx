"use client";

import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import type { StripeElementsOptions } from "@stripe/stripe-js";
import { useState } from "react";
import { toast } from "sonner";
import { formatCents, formatCurrency } from "@/lib/format";
import type { Engagement, PaymentIntentResponse } from "@/types/domain";
import { getStripe } from "../stripe";
import { cancelButton, payButton } from "./payment-styles";

const appearance: StripeElementsOptions["appearance"] = {
  theme: "stripe",
  variables: {
    colorPrimary: "#063231",
    fontFamily: "Onest, sans-serif",
    borderRadius: "6px",
  },
};

/** Inline Stripe Payment Element for one contract's platform fee. */
export function StripeCheckout({
  engagement,
  intent,
  onCancel,
  onPaid,
}: {
  engagement: Engagement;
  intent: PaymentIntentResponse;
  onCancel: () => void;
  onPaid: () => void;
}) {
  return (
    <Elements
      stripe={getStripe()}
      options={{ clientSecret: intent.clientSecret, appearance }}
    >
      <CheckoutForm
        engagement={engagement}
        intent={intent}
        onCancel={onCancel}
        onPaid={onPaid}
      />
    </Elements>
  );
}

function CheckoutForm({
  engagement,
  intent,
  onCancel,
  onPaid,
}: {
  engagement: Engagement;
  intent: PaymentIntentResponse;
  onCancel: () => void;
  onPaid: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [ready, setReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const fee = formatCurrency(intent.amount, intent.currency);
  const value = formatCents(engagement.projectValueCents, engagement.currency);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!stripe || !elements) return;
    setSubmitting(true);
    setMessage(null);
    const result = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
      confirmParams: {
        return_url: `${window.location.origin}/dashboard/payments?engagement=${engagement._id}`,
      },
    });
    setSubmitting(false);
    if (result.error) {
      const text = result.error.message ?? "Your payment could not be completed.";
      setMessage(text);
      toast.error(text);
      return;
    }
    const status = result.paymentIntent?.status;
    if (status === "succeeded" || status === "processing") {
      toast.success("Payment received. Activating your contract…");
      onPaid();
      return;
    }
    setMessage("The payment was not completed. Please try again.");
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6" aria-label="Pay platform fee">
      <p className="rounded-[8px] bg-mist px-4 py-3 font-onest text-[16px] leading-[1.4] font-normal text-ink">
        Platform fee (10% of {value}): <span className="font-semibold">{fee}</span>
      </p>
      <PaymentElement onReady={() => setReady(true)} />
      {message ? (
        <p role="alert" className="font-onest text-[14px] leading-[1.4] text-alert">
          {message}
        </p>
      ) : null}
      <div className="flex flex-col gap-[13px] sm:flex-row sm:flex-wrap sm:items-center">
        <button
          type="submit"
          className={payButton}
          disabled={!stripe || !elements || !ready || submitting}
          aria-busy={submitting}
        >
          {submitting ? "Processing…" : `Pay ${fee}`}
        </button>
        <button
          type="button"
          className={cancelButton}
          onClick={onCancel}
          disabled={submitting}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
