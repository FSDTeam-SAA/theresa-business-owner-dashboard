import type { Metadata } from "next";
import { OverviewPage } from "@/features/overview/components/overview-page";

export const metadata: Metadata = {
  title: "Dashboard | Business Owner Dashboard",
};

export default function DashboardPage() {
  return <OverviewPage />;
}
