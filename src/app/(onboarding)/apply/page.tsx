import type { Metadata } from "next";
import { ApplicationPage } from "@/features/onboarding/components/application-page";

export const metadata: Metadata = {
  title: "Business Owner Application | Business Owner Dashboard",
};

export default function ApplyPage() {
  return <ApplicationPage />;
}
