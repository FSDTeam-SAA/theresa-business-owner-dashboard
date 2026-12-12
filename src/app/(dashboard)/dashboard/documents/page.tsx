import type { Metadata } from "next";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { DocumentsVault } from "@/features/documents/documents-vault";

export const metadata: Metadata = {
  title: "Documents | Business Owner Dashboard",
};

export default function Page() {
  return (
    <>
      <DashboardHeader
        title="Documents"
        subtitle="Securely store contracts, invoices and project files."
      />
      <main className="p-4 sm:p-6">
        <DocumentsVault />
      </main>
    </>
  );
}
