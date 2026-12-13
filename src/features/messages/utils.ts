import { asRef, fullName, refId } from "@/lib/format";
import type {
  EngagementMessage,
  MessageAttachment,
  Id,
  MessagesInbox,
  SupportMessage,
  UserRef,
} from "@/types/domain";

export const SUPPORT_THREAD = "support";
export const MESSAGE_PAGE_SIZE = 50;
export const MESSAGE_MAX_LENGTH = 5000;
export const MAX_ATTACHMENTS = 5;
const TEMP_PREFIX = "temp-";

/** Row of `GET /engagement/inbox/me` (used only for unread counts). */
export type UnreadThread = {
  engagement: { _id: Id; projectTitle?: string };
  lastMessage: EngagementMessage | null;
  unreadCount: number;
};

export type ChatMessage = {
  _id: Id;
  senderId: Id | UserRef;
  text: string;
  attachments?: MessageAttachment[];
  createdAt: string;
};

export type ThreadSummary = {
  /** `"support"` or the engagement id; also the `?thread=` value. */
  id: string;
  kind: "support" | "engagement";
  name: string;
  subtitle: string;
  avatar?: string;
  preview: string;
  lastAt?: string;
  unreadCount: number;
};

/** A message is mine when its sender (populated or bare id) is the session user. */
export function isMine(message: Pick<ChatMessage, "senderId">, userId?: string) {
  return Boolean(userId) && refId(message.senderId) === userId;
}

export function isTempId(id: string) {
  return id.startsWith(TEMP_PREFIX);
}

export function makeOptimisticMessage(
  text: string,
  userId: string,
  now = new Date(),
): ChatMessage {
  return {
    _id: `${TEMP_PREFIX}${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    senderId: userId,
    text,
    createdAt: now.toISOString(),
  };
}

function time(value?: string) {
  const parsed = value ? Date.parse(value) : NaN;
  return Number.isNaN(parsed) ? 0 : parsed;
}

/**
 * Flattens newest-first pages (as the API returns them) into one oldest-first
 * list for rendering, dropping duplicates that polling may introduce.
 */
export function toChronological<T extends ChatMessage>(pages: T[][]): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const page of pages) {
    for (const message of page) {
      if (seen.has(message._id)) continue;
      seen.add(message._id);
      result.push(message);
    }
  }
  return result.sort((a, b) => {
    const diff = time(a.createdAt) - time(b.createdAt);
    if (diff !== 0) return diff;
    // Mongo ids are time-ordered; temp ids sort last within the same instant.
    if (isTempId(a._id) !== isTempId(b._id)) return isTempId(a._id) ? 1 : -1;
    return a._id < b._id ? -1 : a._id > b._id ? 1 : 0;
  });
}

/** Cursor for `?before=`: the oldest id of a full page, otherwise no more pages. */
export function nextCursor(page: ChatMessage[], pageSize = MESSAGE_PAGE_SIZE) {
  if (page.length < pageSize) return undefined;
  return page[page.length - 1]?._id;
}

/** Newest server-side id among the loaded messages (for `PATCH …/read`). */
export function newestPersistedId(messages: ChatMessage[]) {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (!isTempId(messages[index]._id)) return messages[index]._id;
  }
  return undefined;
}

export function previewText(text?: string | null, fallback = "No messages yet") {
  const flat = text?.replace(/\s+/g, " ").trim();
  return flat || fallback;
}

/**
 * Builds the left-column rows: Platform Support first, then engagement threads
 * (most recent activity first) with unread counts merged from `/inbox/me`.
 */
export function buildThreadList(
  inbox: MessagesInbox | undefined,
  unread: UnreadThread[] | undefined,
): ThreadSummary[] {
  const unreadById = new Map<string, number>();
  for (const row of unread ?? []) {
    const id = refId(row.engagement);
    if (id) unreadById.set(id, Math.max(0, row.unreadCount ?? 0));
  }

  const support: SupportMessage | null = inbox?.supportThread.lastMessage ?? null;
  const supportRow: ThreadSummary = {
    id: SUPPORT_THREAD,
    kind: "support",
    name: inbox?.supportThread.title || "Platform Support",
    subtitle: "Bookkeepers Marketplace",
    preview: previewText(support?.text, "Ask our team anything"),
    lastAt: support?.createdAt,
    unreadCount: 0,
  };

  const engagements = (inbox?.engagements ?? []).map((thread, index) => {
    const person = asRef(thread.otherParty);
    const id = String(thread.engagementId);
    return {
      index,
      row: {
        id,
        kind: "engagement" as const,
        name: fullName(person, "Bookkeeper"),
        subtitle: thread.projectTitle
          ? `Bookkeeper · ${thread.projectTitle}`
          : "Bookkeeper",
        avatar: person?.profilePicture,
        preview: previewText(
          thread.lastMessage?.text,
          thread.lastMessage?.attachments?.length
            ? "Sent an attachment"
            : undefined,
        ),
        lastAt: thread.lastMessage?.createdAt,
        unreadCount: unreadById.get(id) ?? 0,
      },
    };
  });

  engagements.sort((a, b) => {
    const diff = time(b.row.lastAt) - time(a.row.lastAt);
    return diff !== 0 ? diff : a.index - b.index;
  });

  return [supportRow, ...engagements.map((entry) => entry.row)];
}
