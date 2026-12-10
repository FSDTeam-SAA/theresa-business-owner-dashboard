import type { Metadata } from "next";
import { ContractDetail } from "@/features/contracts/components/contract-detail";

export const metadata: Metadata = {
  title: "Contract Details | Business Owner Dashboard",
};

export default async function ContractDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ContractDetail id={id} />;
}
