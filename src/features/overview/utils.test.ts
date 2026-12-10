import {
  countCompleted,
  greetingFor,
  greetingTitle,
  isUnread,
  senderName,
  threadHref,
  type RecentMessage,
} from "./utils";

const message = (overrides: Partial<RecentMessage> = {}): RecentMessage => ({
  _id: "m1",
  engagementId: "e1",
  senderId: { _id: "u2", firstName: "Sarah", lastName: "Chen" },
  text: "Can we schedule a call?",
  createdAt: "2026-12-10T08:00:00.000Z",
  ...overrides,
});

it("greets by local hour", () => {
  expect(greetingFor(0)).toBe("Good morning");
  expect(greetingFor(11)).toBe("Good morning");
  expect(greetingFor(12)).toBe("Good afternoon");
  expect(greetingFor(17)).toBe("Good afternoon");
  expect(greetingFor(18)).toBe("Good evening");
});

it("prefers the business name, then the first name", () => {
  expect(greetingTitle("Good morning", "Luminary Co.", "Ann")).toBe(
    "Good morning, Luminary Co.",
  );
  expect(greetingTitle("Good morning", null, "Ann")).toBe("Good morning, Ann");
  expect(greetingTitle("Good morning", "  ", undefined)).toBe("Good morning");
});

it("counts completed engagements only", () => {
  expect(
    countCompleted([
      { status: "completed" },
      { status: "active" },
      { status: "completed" },
      { status: "cancelled" },
    ]),
  ).toBe(2);
  expect(countCompleted(undefined)).toBe(0);
});

it("marks only unread messages from the other party", () => {
  expect(isUnread(message(), "me")).toBe(true);
  expect(isUnread(message({ readAt: "2026-12-10T09:00:00.000Z" }), "me")).toBe(
    false,
  );
  expect(isUnread(message({ senderId: { _id: "me" } }), "me")).toBe(false);
  expect(isUnread(message({ senderId: "me" }), "me")).toBe(false);
});

it("names the sender and links to the thread", () => {
  expect(senderName(message(), "me")).toBe("Sarah Chen");
  expect(senderName(message({ senderId: { _id: "me" } }), "me")).toBe("You");
  expect(senderName(message({ senderId: "u9" }), "me")).toBe("Unknown");
  expect(threadHref(message())).toBe("/dashboard/messages?thread=e1");
});
