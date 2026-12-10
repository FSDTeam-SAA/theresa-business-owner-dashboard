import type { Metadata } from "next";
import { ReviewsPage } from "@/features/reviews/components/reviews-page";

export const metadata: Metadata = {
  title: "Reviews | Business Owner Dashboard",
};

export default function Page() {
  return <ReviewsPage />;
}
