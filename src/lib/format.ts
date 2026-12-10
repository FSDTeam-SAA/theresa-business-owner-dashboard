import { format, formatDistanceToNowStrict, isValid, parseISO } from "date-fns";
import type { Id, UserRef } from "@/types/domain";

function toDate(value?: string | Date | null) {
  if (!value) return null;
  const date = typeof value === "string" ? parseISO(value) : value;
  return isValid(date) ? date : null;
}

/** "Aug 10, 2026" — matches the Figma table date format. */
export function formatDate(value?: string | Date | null, pattern = "MMM dd, yyyy") {
  const date = toDate(value);
  return date ? format(date, pattern) : "—";
}

/** "2h ago" / "1d ago" (Figma message timestamps). */
export function timeAgo(value?: string | Date | null) {
  const date = toDate(value);
  if (!date) return "";
  const diff = Date.now() - date.getTime();
  if (diff < 60_000) return "just now";
  return `${formatDistanceToNowStrict(date)
    .replace(/ seconds?/, "s")
    .replace(/ minutes?/, "m")
    .replace(/ hours?/, "h")
    .replace(/ days?/, "d")
    .replace(/ months?/, "mo")
    .replace(/ years?/, "y")} ago`;
}

export function formatCurrency(amount?: number | null, currency = "usd") {
  if (amount === undefined || amount === null || Number.isNaN(amount))
    return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

export function formatCents(cents?: number | null, currency = "usd") {
  return formatCurrency(
    typeof cents === "number" ? cents / 100 : undefined,
    currency,
  );
}

/** A populated reference, or `undefined` when the API returned a bare id. */
export function asRef<T extends { _id: Id }>(value: T | Id | null | undefined) {
  return value && typeof value === "object" ? value : undefined;
}

export function refId(value: { _id: Id } | Id | null | undefined) {
  if (!value) return "";
  return typeof value === "object" ? value._id : value;
}

export function fullName(
  person?: Pick<UserRef, "firstName" | "lastName"> | null,
  fallback = "Unknown",
) {
  const name = [person?.firstName, person?.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  return name || fallback;
}

export function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"
  );
}

/** "CON-00124"-style reference derived from a Mongo id (stable, not secret). */
export function contractCode(id: Id) {
  const numeric = parseInt(id.slice(-6), 16) % 100000;
  return `CON-${String(numeric).padStart(5, "0")}`;
}
