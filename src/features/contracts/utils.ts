import { format, isValid, parseISO } from "date-fns";
import type { Engagement, EngagementStatus } from "@/types/domain";

export type PillStyle = { label: string; className: string };

/**
 * Contract status → Figma table pill (rectangular, 4px radius, 10% tint).
 * Colours for Active / Sign / Pending Signature come straight from Figma
 * (11560:4948); the remaining states reuse the same tint recipe.
 */
const CONTRACT_STATUS: Record<EngagementStatus, PillStyle> = {
  contacted: {
    label: "Pending Signature",
    className: "bg-[#a48d071a] text-[#d3b300]",
  },
  bookkeeper_signed: {
    label: "Sign",
    className: "bg-[#609dcf1a] text-[#609dcf]",
  },
  awaiting_payment: {
    label: "Awaiting Payment",
    className: "bg-[#a48d071a] text-[#d3b300]",
  },
  active: { label: "Active", className: "bg-[#45845d1a] text-[#45845d]" },
  completed: {
    label: "Completed",
    className: "bg-[#5f72751a] text-brand-400",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-[#dc26261a] text-[#dc2626]",
  },
};

export function contractStatusPill(status: EngagementStatus | string): PillStyle {
  return (
    CONTRACT_STATUS[status as EngagementStatus] ?? {
      label: status ? status.replace(/_/g, " ") : "Unknown",
      className: "bg-[#5f72751a] text-muted-text",
    }
  );
}

/**
 * Rounded "Bdg" pill used in the detail header (Figma: "In Progress" orange).
 * Labels follow the owner's view of each stage.
 */
const HEADER_BADGE: Record<EngagementStatus, PillStyle> = {
  contacted: {
    label: "Pending Signature",
    className: "bg-[#fff8db] text-[#a48d07]",
  },
  bookkeeper_signed: {
    label: "Awaiting Your Signature",
    className: "bg-[#eaf2fa] text-[#3d7ab0]",
  },
  awaiting_payment: {
    label: "Awaiting Payment",
    className: "bg-[#fff8db] text-[#a48d07]",
  },
  active: { label: "In Progress", className: "bg-[#f9ece7] text-[#ce673d]" },
  completed: { label: "Completed", className: "bg-[#e8f0eb] text-[#166534]" },
  cancelled: { label: "Cancelled", className: "bg-[#fdecec] text-[#dc2626]" },
};

export function contractHeaderBadge(status: EngagementStatus | string): PillStyle {
  return (
    HEADER_BADGE[status as EngagementStatus] ?? {
      label: contractStatusPill(status).label,
      className: "bg-[#e7eaea] text-muted-text",
    }
  );
}

/** Scope item pill (Figma: Complete green, In Progress orange, Pending grey). */
export function scopeStatusPill(status?: string | null): PillStyle {
  const value = (status ?? "").toLowerCase().replace(/[\s_-]+/g, "");
  if (["complete", "completed", "done"].includes(value))
    return { label: "Complete", className: "bg-[#e8f0eb] text-[#166534]" };
  if (["inprogress", "active", "started", "ongoing"].includes(value))
    return { label: "In Progress", className: "bg-[#f9ece7] text-[#ce673d]" };
  return { label: "Pending", className: "bg-[#e7eaea] text-muted-text" };
}

const SIGNING_STATUSES: EngagementStatus[] = ["contacted", "bookkeeper_signed"];

/** Contracts that still need signatures (Requests → "Contract Signing"). */
export function signingEngagements(list: Engagement[] = []) {
  return list.filter((item) => SIGNING_STATUSES.includes(item.status));
}

/** Contracts both parties signed whose platform fee is still due. */
export function awaitingPaymentEngagements(list: Engagement[] = []) {
  return list.filter(
    (item) => item.status === "awaiting_payment" && item.paymentStatus !== "paid",
  );
}

/** Contracts whose platform fee has been paid (Payment history). */
export function paidEngagements(list: Engagement[] = []) {
  return list
    .filter((item) => item.paymentStatus === "paid")
    .sort((a, b) => dateValue(b.paidAt) - dateValue(a.paidAt));
}

/** The owner may sign only after the bookkeeper has signed. */
export function canOwnerSign(engagement: Pick<Engagement, "status">) {
  return engagement.status === "bookkeeper_signed";
}

/** The backend accepts a decline only before both parties signed. */
export function canDecline(engagement: Pick<Engagement, "status">) {
  return SIGNING_STATUSES.includes(engagement.status);
}

function dateValue(value?: string | null) {
  if (!value) return 0;
  const date = parseISO(value);
  return isValid(date) ? date.getTime() : 0;
}

/** "Aug 10 – Aug 17" (createdAt → deadline), or "—" without a deadline. */
export function contractPeriod(start?: string | null, end?: string | null) {
  if (!start || !end) return "—";
  const from = parseISO(start);
  const to = parseISO(end);
  if (!isValid(from) || !isValid(to)) return "—";
  return `${format(from, "MMM dd")} – ${format(to, "MMM dd")}`;
}

/** Only absolute https links are opened from user-supplied data. */
export function isHttpsUrl(value?: string | null): value is string {
  if (!value) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

/** Client-side paging over an already-loaded list. */
export function paginate<T>(list: T[], page: number, limit: number) {
  const totalPages = Math.max(1, Math.ceil(list.length / limit));
  const current = Math.min(Math.max(page, 1), totalPages);
  return {
    items: list.slice((current - 1) * limit, current * limit),
    meta: { page: current, limit, total: list.length, totalPages },
  };
}
