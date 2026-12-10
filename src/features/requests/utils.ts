import { asRef, fullName } from "@/lib/format";
import type {
  Bookkeeper,
  Id,
  MeetingSchedule,
  MeetingStatus,
  RequestStatus,
} from "@/types/domain";

export const REQUEST_TABS = [
  { value: "requests", label: "Requests" },
  { value: "contracts", label: "Contract Signing" },
  { value: "meetings", label: "Meeting Link" },
] as const;

export type RequestsTab = (typeof REQUEST_TABS)[number]["value"];

/** `?tab=` → a known tab, defaulting to "requests". */
export function parseTab(value?: string | null): RequestsTab {
  return REQUEST_TABS.some((tab) => tab.value === value)
    ? (value as RequestsTab)
    : "requests";
}

/** Interview request status → Figma "Bdg" pill colours. */
export function requestStatusPill(status: RequestStatus | string) {
  switch (status) {
    case "accepted":
      return { label: "Accepted", className: "bg-[#e8f0eb] text-[#166534]" };
    case "rejected":
      return { label: "Rejected", className: "bg-[#fdecec] text-[#dc2626]" };
    default:
      return { label: "Pending", className: "bg-[#ffeeb8] text-[#ce673d]" };
  }
}

/** Meeting status → dot + label (Figma: green "Meeting Scheduled"). */
export function meetingStatusMeta(status: MeetingStatus | string) {
  switch (status) {
    case "scheduled":
      return { label: "Meeting Scheduled", className: "text-[#166534]" };
    case "completed":
      return { label: "Completed", className: "text-brand-400" };
    case "cancelled":
      return { label: "Cancelled", className: "text-[#dc2626]" };
    default:
      return { label: "Pending", className: "text-[#ce673d]" };
  }
}

/**
 * The API lets participants complete or cancel a meeting only while it is
 * scheduled and its interview request is accepted.
 */
export function canChangeMeetingStatus(meeting: Pick<MeetingSchedule, "status" | "requestId">) {
  if (meeting.status !== "scheduled") return false;
  const request = asRef(meeting.requestId);
  return !request || request.status === undefined || request.status === "accepted";
}

/** Bookkeeper display name and photo from a populated Bookkeeper doc. */
export function bookkeeperIdentity(value?: Bookkeeper | Id | null) {
  const bookkeeper = asRef(value ?? undefined);
  const user = asRef(bookkeeper?.userId ?? undefined);
  const name = fullName(
    bookkeeper?.firstName || bookkeeper?.lastName ? bookkeeper : user,
    "Bookkeeper",
  );
  return {
    id: bookkeeper?._id ?? (typeof value === "string" ? value : ""),
    name,
    photo: bookkeeper?.profilePicture || user?.profilePicture || undefined,
  };
}
