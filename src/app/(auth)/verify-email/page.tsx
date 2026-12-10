import type { Metadata } from "next";
import { VerifyEmailForm } from "@/features/auth/components/verify-email-form";

export const metadata: Metadata = {
  title: "Verify Email | Business Owner Dashboard",
};

export default function VerifyEmailPage() {
  return <VerifyEmailForm />;
}
