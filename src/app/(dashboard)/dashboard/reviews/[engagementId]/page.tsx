import type { Metadata } from "next";
import { WriteReviewPage } from "@/features/reviews/components/write-review-page";

export const metadata: Metadata = {
  title: "Write a Review | Business Owner Dashboard",
};

export default async function Page({
  params,
}: {
  params: Promise<{ engagementId: string }>;
}) {
  const { engagementId } = await params;
  return <WriteReviewPage engagementId={engagementId} />;
}
