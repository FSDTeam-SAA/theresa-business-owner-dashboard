import type { Metadata } from "next";
import { MatchesOverview } from "@/features/matches/components/matches-overview";

export const metadata: Metadata = {
  title: "AI Matched Bookkeepers | Business Owner Dashboard",
};

export default function MatchesPage() {
  return <MatchesOverview />;
}
