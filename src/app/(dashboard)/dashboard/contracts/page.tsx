import type { Metadata } from "next";
import { ContractsView } from "@/features/contracts/components/contracts-view";

export const metadata: Metadata = {
  title: "Contracts | Business Owner Dashboard",
};

export default function ContractsPage() {
  return <ContractsView />;
}
