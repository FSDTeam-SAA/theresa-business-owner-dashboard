import { fullName, refId } from "@/lib/format";
import type {
  BusinessOverview,
  Engagement,
  EngagementMessage,
  UserRef,
} from "@/types/domain";

/** "Good morning" before noon, "Good afternoon" until 6pm, then "Good evening". */
export function greetingFor(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

/** Header title: greeting plus the business name, else the owner's first name. */
export function greetingTitle(
  greeting: string,
  businessName?: string | null,
  firstName?: string | null,
) {
  const name = businessName?.trim() || firstName?.trim();
  return name ? `${greeting}, ${name}` : greeting;
}

export function countCompleted(engagements: Pick<Engagement, "status">[] = []) {
  return engagements.filter((engagement) => engagement.status === "completed")
    .length;
}

export type RecentMessage = BusinessOverview["recentMessages"][number];

/** Unread = never read and sent by the other party. */
export function isUnread(
  message: Pick<EngagementMessage, "readAt" | "senderId">,
  myId?: string | null,
) {
  return !message.readAt && refId(message.senderId) !== (myId ?? "");
}

export function senderName(message: RecentMessage, myId?: string | null) {
  if (myId && refId(message.senderId) === myId) return "You";
  const sender =
    typeof message.senderId === "object" ? (message.senderId as UserRef) : null;
  return fullName(sender);
}

export function senderPhoto(message: RecentMessage) {
  return typeof message.senderId === "object"
    ? message.senderId.profilePicture
    : undefined;
}

export function threadHref(message: Pick<EngagementMessage, "engagementId">) {
  return `/dashboard/messages?thread=${encodeURIComponent(message.engagementId)}`;
}
