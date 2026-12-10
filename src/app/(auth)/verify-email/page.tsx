import type { Metadata } from "next";
import { VerifyEmailForm } from "@/features/auth/components/verify-email-form";

export const metadata: Metadata = {
  title: "Verify Email | The Bookkeepers Marketplace",
};

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string | string[] }>;
}) {
  const { mode } = await searchParams;
  return <VerifyEmailForm mode={mode === "signup" ? "signup" : "recovery"} />;
}
