import type { Metadata } from "next";
import { CandidateProfile } from "@/features/matches/components/candidate-profile";

export const metadata: Metadata = {
  title: "View Candidate | Business Owner Dashboard",
};

export default async function CandidatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CandidateProfile id={id} />;
}
