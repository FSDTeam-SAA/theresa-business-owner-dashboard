import type { Metadata } from "next";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { RealtimeProvider } from "@/Providers/RealtimeProvider";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RealtimeProvider>
      <DashboardShell>{children}</DashboardShell>
    </RealtimeProvider>
  );
}
