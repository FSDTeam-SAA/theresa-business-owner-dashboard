import { cn } from "@/lib/utils";
import type { EngagementStatus } from "@/types/domain";
import {
  contractHeaderBadge,
  contractStatusPill,
  scopeStatusPill,
} from "../utils";
import { rectPill, roundPill } from "./styles";

export function ContractStatusPill({
  status,
  className,
}: {
  status: EngagementStatus;
  className?: string;
}) {
  const pill = contractStatusPill(status);
  return <span className={cn(rectPill, pill.className, className)}>{pill.label}</span>;
}

export function ContractHeaderBadge({ status }: { status: EngagementStatus }) {
  const pill = contractHeaderBadge(status);
  return <span className={cn(roundPill, pill.className)}>{pill.label}</span>;
}

export function ScopeStatusPill({ status }: { status?: string }) {
  const pill = scopeStatusPill(status);
  return <span className={cn(roundPill, pill.className)}>{pill.label}</span>;
}
