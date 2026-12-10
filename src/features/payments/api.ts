"use client";

import { useMutation } from "@tanstack/react-query";
import { sendData } from "@/lib/http";
import type { Id, PaymentIntentResponse } from "@/types/domain";

/**
 * `POST /engagement/:id/payment`: creates (or reuses) the Stripe intent for
 * the 10% platform fee. `amount` is in dollars. 503 when Stripe is off.
 */
export function useCreatePaymentIntent() {
  return useMutation({
    mutationFn: (id: Id) =>
      sendData<PaymentIntentResponse>(
        "post",
        `/engagement/${encodeURIComponent(id)}/payment`,
      ),
  });
}
