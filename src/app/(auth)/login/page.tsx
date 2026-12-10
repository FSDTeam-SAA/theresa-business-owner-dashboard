import type { Metadata } from "next";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = {
  title: "Log In | Business Owner Dashboard",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    callbackUrl?: string | string[];
    verified?: string | string[];
  }>;
}) {
  const { callbackUrl, verified } = await searchParams;
  return (
    <LoginForm
      callbackUrl={typeof callbackUrl === "string" ? callbackUrl : undefined}
      verified={verified === "1"}
    />
  );
}
