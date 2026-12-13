"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { getData, getPage, sendData } from "@/lib/http";
import { queryKeys } from "@/lib/query-keys";
import type {
  ActiveSubscription,
  Id,
  PaymentIntentResponse,
  PaymentRecord,
  SubscriptionPlan,
} from "@/types/domain";

/** `GET /subscribe` is paginated (default 10); plans are few, ask for plenty. */
export async function fetchPlans() {
  const page = await getPage<SubscriptionPlan>("/subscribe", {
    page: 1,
    limit: 100,
  });
  return page.data;
}

/** `GET /payment/me/active`: purchases that have not lapsed. */
export function fetchActiveSubscriptions() {
  return getData<ActiveSubscription[]>("/payment/me/active");
}

export function fetchPaymentHistory() {
  return getData<PaymentRecord[]>("/payment/me/history");
}

export function usePlans() {
  return useQuery({
    queryKey: queryKeys.subscriptionPlans,
    queryFn: fetchPlans,
    staleTime: 60_000,
  });
}

export function useActiveSubscriptions() {
  const { status } = useSession();
  return useQuery({
    queryKey: queryKeys.activeSubscriptions,
    queryFn: fetchActiveSubscriptions,
    enabled: status === "authenticated",
    staleTime: 30_000,
  });
}

export function usePaymentHistory() {
  const { status } = useSession();
  return useQuery({
    queryKey: queryKeys.paymentHistory,
    queryFn: fetchPaymentHistory,
    enabled: status === "authenticated",
    staleTime: 30_000,
  });
}

/**
 * `POST /payment/:subscribeId`: creates (or reuses) the Stripe intent. 400
 * "You already have this subscription" while active; 503 when Stripe is off.
 */
export function useCreateSubscriptionIntent() {
  return useMutation({
    mutationFn: (planId: Id) =>
      sendData<PaymentIntentResponse>(
        "post",
        `/payment/${encodeURIComponent(planId)}`,
      ),
  });
}
