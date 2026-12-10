"use client";

import Link from "next/link";
import { forwardRef, useState } from "react";
import { toast } from "sonner";
import { UserAvatar } from "@/components/shared/user-avatar";
import { asRef, formatCents, formatDate, fullName } from "@/lib/format";
import { getErrorMessage } from "@/lib/http";
import { cn } from "@/lib/utils";
import type { Engagement, PaymentIntentResponse } from "@/types/domain";
import { useCreatePaymentIntent } from "../api";
import { stripeConfigured } from "../stripe";
import type { ActivationState } from "../utils";
import { cancelButton, cardLabel, payButton } from "./payment-styles";
import { StripeCheckout } from "./stripe-checkout";

type PaymentCardProps = {
  engagement: Engagement;
  highlighted: boolean;
  activation: ActivationState;
  onPaid: () => void;
  onRefresh: () => void;
};

/** One contract awaiting its platform fee (Figma 11438:16616). */
export const PaymentCard = forwardRef<HTMLLIElement, PaymentCardProps>(
  function PaymentCard(
    { engagement, highlighted, activation, onPaid, onRefresh },
    ref,
  ) {
    const [intent, setIntent] = useState<PaymentIntentResponse | null>(null);
    const [failure, setFailure] = useState<string | null>(null);
    const createIntent = useCreatePaymentIntent();
    const bookkeeper = asRef(engagement.bookkeeperId);
    const name = fullName(bookkeeper, "Bookkeeper");
    const titleId = `payment-${engagement._id}-title`;

    function startCheckout() {
      setFailure(null);
      createIntent.mutate(engagement._id, {
        onSuccess: (data) => {
          if (!data?.clientSecret) {
            const text = "Payment could not be started. Please try again.";
            setFailure(text);
            toast.error(text);
            return;
          }
          setIntent(data);
        },
        onError: (error) => {
          const text = getErrorMessage(error);
          setFailure(text);
          toast.error(text);
        },
      });
    }

    return (
      <li
        ref={ref}
        aria-labelledby={titleId}
        className={cn(
          "flex scroll-mt-6 flex-col gap-6 rounded-[12px] border-t-4 border-brand-900 bg-white p-4 shadow-[4px_4px_10px_0px_#0000001a] transition-shadow sm:p-6",
          highlighted && "ring-2 ring-brand-400 ring-offset-2 ring-offset-mist",
        )}
      >
        <div className="flex flex-col gap-2 leading-[1.2]">
          <p className={cardLabel}>Project Name</p>
          <h2
            id={titleId}
            className="font-onest text-[18px] leading-[1.2] font-semibold break-words text-ink"
          >
            {engagement.projectTitle || "Untitled contract"}
          </h2>
          <p className="font-onest text-[14px] leading-[1.2] font-light text-[#4d5a6d]">
            Value: {formatCents(engagement.projectValueCents, engagement.currency)} · Due:{" "}
            {formatDate(engagement.deadline)}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <p className={cardLabel}>Bookkeeper Name</p>
          <div className="flex items-center gap-2.5 border-b border-[#c3c3c3] pb-4">
            <UserAvatar name={name} src={bookkeeper?.profilePicture} size={40} />
            <p className="min-w-0 flex-1 truncate font-onest text-[16px] leading-[1.2] font-medium text-[#031c1b]">
              {name}
            </p>
          </div>
        </div>

        {activation !== "idle" ? (
          <ActivationPanel
            state={activation}
            engagementId={engagement._id}
            onRefresh={onRefresh}
          />
        ) : intent ? (
          <StripeCheckout
            engagement={engagement}
            intent={intent}
            onCancel={() => setIntent(null)}
            onPaid={onPaid}
          />
        ) : (
          <div className="flex flex-col gap-3">
            {stripeConfigured ? null : (
              <p
                role="note"
                className="rounded-[8px] bg-[#fff7ed] px-4 py-3 font-onest text-[14px] leading-[1.4] text-alert"
              >
                Online payments are not configured yet. Please try again later
                or contact Platform Support.
              </p>
            )}
            {failure ? (
              <p role="alert" className="font-onest text-[14px] leading-[1.4] text-alert">
                {failure}
              </p>
            ) : null}
            <div className="flex flex-col gap-[13px] sm:flex-row sm:flex-wrap sm:items-center">
              <button
                type="button"
                className={payButton}
                onClick={startCheckout}
                disabled={!stripeConfigured || createIntent.isPending}
                aria-busy={createIntent.isPending}
              >
                {createIntent.isPending ? "Starting checkout…" : "Pay For Contract"}
              </button>
              <button type="button" className={cancelButton} disabled>
                Cancel
              </button>
            </div>
          </div>
        )}
      </li>
    );
  },
);

function ActivationPanel({
  state,
  engagementId,
  onRefresh,
}: {
  state: Exclude<ActivationState, "idle">;
  engagementId: string;
  onRefresh: () => void;
}) {
  if (state === "active")
    return (
      <div
        role="status"
        className="flex flex-col gap-4 rounded-[8px] bg-[#e8f0eb] p-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <p className="font-onest text-[16px] leading-[1.4] font-medium text-[#166534]">
          Contract active. You can now work with your bookkeeper.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href={`/dashboard/messages?thread=${engagementId}`}
            className={cn(payButton, "h-[42px] sm:min-w-0")}
          >
            Message Bookkeeper
          </Link>
          <Link
            href={`/dashboard/contracts/${engagementId}`}
            className={cn(cancelButton, "h-[42px] sm:w-auto")}
          >
            View Contract
          </Link>
        </div>
      </div>
    );
  if (state === "timeout")
    return (
      <div role="status" className="flex flex-col gap-3 rounded-[8px] bg-mist p-4">
        <p className="font-onest text-[14px] leading-[1.5] text-ink-400">
          Payment received. Activation is taking longer than usual; your
          contract becomes active as soon as Stripe confirms the payment.
        </p>
        <button
          type="button"
          onClick={onRefresh}
          className={cn(cancelButton, "h-[42px] sm:w-fit sm:px-6")}
        >
          Check again
        </button>
      </div>
    );
  return (
    <p
      role="status"
      className="flex items-center gap-3 rounded-[8px] bg-mist p-4 font-onest text-[14px] leading-[1.4] text-ink-400"
    >
      <span
        aria-hidden="true"
        className="size-4 animate-spin rounded-full border-2 border-brand-900 border-t-transparent"
      />
      Payment received. Activating your contract…
    </p>
  );
}
