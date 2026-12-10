import type { Metadata } from "next";
import { MatchedBookkeepers } from "@/features/matches/components/matched-bookkeepers";

export const metadata: Metadata = {
  title: "Matched Bookkeepers | Business Owner Dashboard",
};

export default function MatchedBookkeepersPage() {
  return <MatchedBookkeepers />;
}
