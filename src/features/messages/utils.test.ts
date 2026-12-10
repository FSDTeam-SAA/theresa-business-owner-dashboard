import type { EngagementMessage, MessagesInbox } from "@/types/domain";
import {
  buildThreadList,
  isMine,
  isTempId,
  makeOptimisticMessage,
  newestPersistedId,
  nextCursor,
  previewText,
  SUPPORT_THREAD,
  toChronological,
  type UnreadThread,
} from "./utils";

function msg(id: string, createdAt: string, senderId = "other"): EngagementMessage {
  return { _id: id, engagementId: "e1", senderId, text: id, createdAt };
}

describe("isMine", () => {
  it("matches bare and populated sender ids against the session user", () => {
    expect(isMine({ senderId: "u1" }, "u1")).toBe(true);
    expect(isMine({ senderId: { _id: "u1", firstName: "A" } }, "u1")).toBe(true);
    expect(isMine({ senderId: "u2" }, "u1")).toBe(false);
  });

  it("is never mine without a session user", () => {
    expect(isMine({ senderId: "" }, undefined)).toBe(false);
    expect(isMine({ senderId: "u1" }, "")).toBe(false);
  });
});

describe("toChronological", () => {
  it("flattens newest-first pages into oldest-first order without duplicates", () => {
    const page1 = [msg("c", "2026-01-03T00:00:00Z"), msg("b", "2026-01-02T00:00:00Z")];
    const page2 = [msg("b", "2026-01-02T00:00:00Z"), msg("a", "2026-01-01T00:00:00Z")];
    expect(toChronological([page1, page2]).map((m) => m._id)).toEqual(["a", "b", "c"]);
  });

  it("keeps an optimistic message after persisted ones from the same instant", () => {
    const at = new Date("2026-01-01T00:00:00Z");
    const temp = makeOptimisticMessage("hi", "me", at);
    const real = msg("z", at.toISOString(), "me");
    expect(toChronological([[temp, real]]).map((m) => m._id)).toEqual(["z", temp._id]);
  });
});

describe("cursors", () => {
  it("returns the oldest id only for a full page", () => {
    const full = Array.from({ length: 3 }, (_, i) => msg(`m${3 - i}`, "2026-01-01T00:00:00Z"));
    expect(nextCursor(full, 3)).toBe("m1");
    expect(nextCursor(full.slice(0, 2), 3)).toBeUndefined();
  });

  it("finds the newest persisted id, skipping optimistic messages", () => {
    const temp = makeOptimisticMessage("pending", "me");
    expect(isTempId(temp._id)).toBe(true);
    expect(newestPersistedId([msg("a", "2026-01-01T00:00:00Z"), temp])).toBe("a");
    expect(newestPersistedId([temp])).toBeUndefined();
  });
});

describe("buildThreadList", () => {
  const inbox: MessagesInbox = {
    supportThread: {
      title: "Platform Support",
      lastMessage: {
        _id: "s1",
        userId: "me",
        senderId: "admin",
        text: "Welcome  aboard\nfriend",
        createdAt: "2026-01-05T00:00:00Z",
      },
    },
    engagements: [
      {
        engagementId: "old",
        projectTitle: "Catch-up",
        status: "active",
        otherParty: { _id: "b1", firstName: "Nathan", lastName: "Brooks" },
        lastMessage: msg("x", "2026-01-01T00:00:00Z"),
      },
      {
        engagementId: "new",
        projectTitle: "Payroll",
        status: "active",
        otherParty: { _id: "b2", firstName: "Sarah", profilePicture: "https://x/y.png" },
        lastMessage: msg("y", "2026-01-04T00:00:00Z"),
      },
    ],
  };
  const unread: UnreadThread[] = [
    { engagement: { _id: "old" }, lastMessage: null, unreadCount: 3 },
    { engagement: { _id: "missing" }, lastMessage: null, unreadCount: 9 },
  ];

  it("puts support first and sorts engagements by latest activity", () => {
    const list = buildThreadList(inbox, unread);
    expect(list.map((t) => t.id)).toEqual([SUPPORT_THREAD, "new", "old"]);
    expect(list[0]).toMatchObject({
      kind: "support",
      subtitle: "Bookkeepers Marketplace",
      preview: "Welcome aboard friend",
    });
  });

  it("merges unread counts by engagement id and builds bookkeeper subtitles", () => {
    const [, sarah, nathan] = buildThreadList(inbox, unread);
    expect(nathan).toMatchObject({
      name: "Nathan Brooks",
      subtitle: "Bookkeeper · Catch-up",
      unreadCount: 3,
    });
    expect(sarah).toMatchObject({ unreadCount: 0, avatar: "https://x/y.png" });
  });

  it("still returns the support row before the inbox loads", () => {
    const list = buildThreadList(undefined, undefined);
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe(SUPPORT_THREAD);
  });

  it("falls back for empty previews", () => {
    expect(previewText("   ")).toBe("No messages yet");
  });
});
