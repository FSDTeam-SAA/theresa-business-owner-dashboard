import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingRows } from "@/components/shared/query-states";
import { RequestsView } from "@/features/requests/components/requests-view";

export const metadata: Metadata = {
  title: "Requests | Business Owner Dashboard",
};

export default function RequestsPage() {
  return (
    <Suspense fallback={<LoadingRows rows={3} className="p-6" />}>
      <RequestsView />
    </Suspense>
  );
}
