import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingRows } from "@/components/shared/query-states";
import { SettingsPage } from "@/features/settings/components/settings-page";

export const metadata: Metadata = {
  title: "Settings | Business Owner Dashboard",
};

export default function Page() {
  return (
    <Suspense fallback={<LoadingRows rows={3} className="p-6" />}>
      <SettingsPage />
    </Suspense>
  );
}
