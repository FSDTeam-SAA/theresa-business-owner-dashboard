import { getErrorMessage, getErrorStatus } from "@/lib/http";
import type { Engagement } from "@/types/domain";

/**
 * The API has no "reviews I wrote" endpoint, so the engagements this browser
 * has reviewed are remembered locally (written after a successful submit or
 * an "already reviewed" 409).
 */
export const REVIEWED_STORAGE_KEY = "owner-reviewed-engagements";
const REVIEWED_EVENT = "owner-reviewed-engagements-change";
export const COMMENT_MAX_LENGTH = 2000;
export const REVIEWS_PAGE_SIZE = 10;

export function parseReviewedIds(raw: string | null | undefined): Set<string> {
  if (!raw) return new Set();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(
      parsed.filter(
        (value): value is string => typeof value === "string" && !!value,
      ),
    );
  } catch {
    return new Set();
  }
}

function storage() {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function readReviewedRaw() {
  return storage()?.getItem(REVIEWED_STORAGE_KEY) ?? "";
}

export function markEngagementReviewed(engagementId: string) {
  const store = storage();
  if (!store || !engagementId) return;
  const ids = parseReviewedIds(store.getItem(REVIEWED_STORAGE_KEY));
  if (ids.has(engagementId)) return;
  ids.add(engagementId);
  store.setItem(REVIEWED_STORAGE_KEY, JSON.stringify([...ids]));
  window.dispatchEvent(new Event(REVIEWED_EVENT));
}

/** `useSyncExternalStore` subscription (same tab + other tabs). */
export function subscribeReviewed(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === REVIEWED_STORAGE_KEY) onChange();
  };
  window.addEventListener(REVIEWED_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(REVIEWED_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** Completed engagements, most recently completed first. */
export function completedEngagements(list: Engagement[] | undefined) {
  const time = (item: Engagement) =>
    Date.parse(item.completedAt ?? item.updatedAt ?? item.createdAt) || 0;
  return (list ?? [])
    .filter((item) => item.status === "completed")
    .sort((a, b) => time(b) - time(a));
}

/**
 * The review endpoint answers 409 both for "already reviewed" and for
 * "complete the engagement first", so only the former counts as reviewed.
 */
export function isAlreadyReviewedError(error: unknown) {
  return (
    getErrorStatus(error) === 409 &&
    /already reviewed/i.test(getErrorMessage(error, ""))
  );
}

/** Filled/empty flags for a 0–5 average, rounded to the nearest whole star. */
export function starFills(average: number, total = 5) {
  const value = Math.max(0, Math.min(total, Math.round(average)));
  return Array.from({ length: total }, (_, index) => index < value);
}
