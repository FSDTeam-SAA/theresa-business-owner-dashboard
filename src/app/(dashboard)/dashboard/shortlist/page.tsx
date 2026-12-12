import type { Metadata } from "next";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { ShortlistPage } from "@/features/shortlist/shortlist-page";

export const metadata: Metadata = {
  title: "Shortlist | Business Owner Dashboard",
};

export default function Page() {
  return (
    <>
      <DashboardHeader
        title="Shortlist"
        subtitle="Bookkeepers you saved. Compare them side by side."
      />
      <ShortlistPage />
    </>
  );
}
