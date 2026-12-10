import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingRows } from "@/components/shared/query-states";
import { PaymentsView } from "@/features/payments/components/payments-view";

export const metadata: Metadata = {
  title: "Payments | Business Owner Dashboard",
};

export default function PaymentsPage() {
  return (
    <Suspense fallback={<LoadingRows rows={2} className="p-6" />}>
      <PaymentsView />
    </Suspense>
  );
}
