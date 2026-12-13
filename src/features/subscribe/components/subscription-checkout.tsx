"use client";

import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import type { StripeElementsOptions } from "@stripe/stripe-js";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { dialogClass } from "@/features/contracts/components/styles";
import {
  cancelButton,
  payButton,
} from "@/features/payments/components/payment-styles";
import { getStripe, stripeConfigured } from "@/features/payments/stripe";
import { formatCurrency } from "@/lib/format";
import { getErrorMessage } from "@/lib/http";
import { queryKeys } from "@/lib/query-keys";
import type { PaymentIntentResponse, SubscriptionPlan } from "@/types/domain";
import { fetchActiveSubscriptions, useCreateSubscriptionIntent } from "../api";
import {
  CONFIRM_POLL_MS,
  CONFIRM_TIMEOUT_MS,
  durationLabel,
  isPlanActive,
} from "../utils";

const appearance: StripeElementsOptions["appearance"] = {
  theme: "stripe",
  variables: {
    colorPrimary: "#063231",
    fontFamily: "Onest, sans-serif",
    borderRadius: "6px",
  },
};

type Phase =
  "starting" | "pay" | "confirming" | "success" | "timeout" | "error";

/** Checkout dialog for one plan: intent → card → wait for the webhook. */
export function SubscriptionCheckout({
  plan,
  onClose,
}: {
  plan: SubscriptionPlan | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={plan !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={dialogClass}>
        {plan ? (
          <CheckoutBody key={plan._id} plan={plan} onClose={onClose} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function CheckoutBody({
  plan,
  onClose,
}: {
  plan: SubscriptionPlan;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const createIntent = useCreateSubscriptionIntent();
  const [phase, setPhase] = useState<Phase>(
    stripeConfigured ? "starting" : "error",
  );
  const [intent, setIntent] = useState<PaymentIntentResponse | null>(null);
  const [error, setError] = useState<string | null>(
    stripeConfigured ? null : "Payments are not available right now.",
  );
  const started = useRef(false);

  useEffect(() => {
    if (!stripeConfigured || started.current) return;
    started.current = true;
    createIntent.mutate(plan._id, {
      onSuccess: (data) => {
        if (!data?.clientSecret) {
          setError("Payment could not be started. Please try again.");
          setPhase("error");
          return;
        }
        setIntent(data);
        setPhase("pay");
      },
      onError: (err) => {
        setError(getErrorMessage(err));
        setPhase("error");
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan._id]);

  // After the card is confirmed, wait for the Stripe webhook to activate it.
  useEffect(() => {
    if (phase !== "confirming") return;
    let ticks = 0;
    let cancelled = false;
    const timer = setInterval(async () => {
      ticks += 1;
      try {
        const list = await fetchActiveSubscriptions();
        if (cancelled) return;
        if (isPlanActive(plan, list)) {
          clearInterval(timer);
          queryClient.setQueryData(queryKeys.activeSubscriptions, list);
          void queryClient.invalidateQueries({
            queryKey: queryKeys.paymentHistory,
          });
          setPhase("success");
          return;
        }
      } catch {
        // Transient error: keep polling until the window closes.
      }
      if (!cancelled && ticks * CONFIRM_POLL_MS >= CONFIRM_TIMEOUT_MS) {
        clearInterval(timer);
        void queryClient.invalidateQueries({
          queryKey: queryKeys.activeSubscriptions,
        });
        void queryClient.invalidateQueries({
          queryKey: queryKeys.paymentHistory,
        });
        setPhase("timeout");
      }
    }, CONFIRM_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [phase, plan, queryClient]);

  return (
    <>
      <DialogHeader>
        <DialogTitle className="font-onest text-[24px] leading-[1.2] font-medium text-ink">
          {plan.planName}
        </DialogTitle>
        <DialogDescription className="font-onest text-[14px] leading-[1.5] font-light text-muted-text">
          {formatCurrency(plan.price)} · {durationLabel(plan.durationDays)}
        </DialogDescription>
      </DialogHeader>

      <div aria-live="polite" className="flex flex-col gap-4">
        {phase === "starting" ? (
          <p role="status" className="font-onest text-[14px] text-ink-400">
            Starting checkout…
          </p>
        ) : null}
        {phase === "error" ? (
          <>
            <p
              role="alert"
              className="font-onest text-[14px] leading-[1.4] text-alert"
            >
              {error}
            </p>
            <button type="button" className={cancelButton} onClick={onClose}>
              Close
            </button>
          </>
        ) : null}
        {phase === "pay" && intent ? (
          <Elements
            stripe={getStripe()}
            options={{ clientSecret: intent.clientSecret, appearance }}
          >
            <PayForm
              plan={plan}
              intent={intent}
              onCancel={onClose}
              onPaid={() => {
                toast.success("Payment received. Confirming your plan…");
                setPhase("confirming");
              }}
            />
          </Elements>
        ) : null}
        {phase === "confirming" ? (
          <p
            role="status"
            className="flex items-center gap-3 rounded-[8px] bg-mist p-4 font-onest text-[14px] leading-[1.4] text-ink-400"
          >
            <span
              aria-hidden="true"
              className="size-4 animate-spin rounded-full border-2 border-brand-900 border-t-transparent"
            />
            Payment received. Confirming your plan…
          </p>
        ) : null}
        {phase === "success" ? (
          <>
            <p
              role="status"
              className="rounded-[8px] bg-[#e8f0eb] p-4 font-onest text-[16px] leading-[1.4] font-medium text-[#166534]"
            >
              Your {plan.planName} plan is now active.
            </p>
            <button type="button" className={payButton} onClick={onClose}>
              Done
            </button>
          </>
        ) : null}
        {phase === "timeout" ? (
          <>
            <p
              role="status"
              className="rounded-[8px] bg-mist p-4 font-onest text-[14px] leading-[1.5] text-ink-400"
            >
              Your payment is being confirmed; this page will update shortly.
            </p>
            <button type="button" className={cancelButton} onClick={onClose}>
              Close
            </button>
          </>
        ) : null}
      </div>
    </>
  );
}

function PayForm({
  plan,
  intent,
  onCancel,
  onPaid,
}: {
  plan: SubscriptionPlan;
  intent: PaymentIntentResponse;
  onCancel: () => void;
  onPaid: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [ready, setReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const total = formatCurrency(intent.amount ?? plan.price, intent.currency);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!stripe || !elements) return;
    setSubmitting(true);
    setMessage(null);
    const result = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
      confirmParams: {
        return_url: `${window.location.origin}/dashboard/subscribe`,
      },
    });
    setSubmitting(false);
    if (result.error) {
      const text =
        result.error.message ?? "Your payment could not be completed.";
      setMessage(text);
      toast.error(text);
      return;
    }
    const status = result.paymentIntent?.status;
    if (status === "succeeded" || status === "processing") {
      onPaid();
      return;
    }
    setMessage("The payment was not completed. Please try again.");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-6"
      aria-label={`Pay for ${plan.planName}`}
    >
      <PaymentElement onReady={() => setReady(true)} />
      {message ? (
        <p
          role="alert"
          className="font-onest text-[14px] leading-[1.4] text-alert"
        >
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
          {submitting ? "Processing…" : `Pay ${total}`}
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
