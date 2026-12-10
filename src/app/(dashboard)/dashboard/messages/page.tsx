import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingRows } from "@/components/shared/query-states";
import { MessagesPage } from "@/features/messages/components/messages-page";

export const metadata: Metadata = {
  title: "Messages | Business Owner Dashboard",
};

export default function Page() {
  return (
    <Suspense fallback={<LoadingRows rows={4} className="p-6" />}>
      <MessagesPage />
    </Suspense>
  );
}
