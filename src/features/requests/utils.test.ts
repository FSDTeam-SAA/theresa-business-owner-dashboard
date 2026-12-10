import type { Bookkeeper, InterviewRequest } from "@/types/domain";
import {
  bookkeeperIdentity,
  canChangeMeetingStatus,
  meetingStatusMeta,
  parseTab,
  requestStatusPill,
} from "./utils";

describe("parseTab", () => {
  it.each([
    ["requests", "requests"],
    ["contracts", "contracts"],
    ["meetings", "meetings"],
    ["payments", "requests"],
    [null, "requests"],
    ["", "requests"],
  ])("maps ?tab=%s to %s", (value, tab) => {
    expect(parseTab(value)).toBe(tab);
  });
});

describe("status maps", () => {
  it.each([
    ["pending", "Pending", "text-[#ce673d]"],
    ["accepted", "Accepted", "text-[#166534]"],
    ["rejected", "Rejected", "text-[#dc2626]"],
  ])("shows request %s as %s", (status, label, colour) => {
    const pill = requestStatusPill(status);
    expect(pill.label).toBe(label);
    expect(pill.className).toContain(colour);
  });

  it.each([
    ["scheduled", "Meeting Scheduled"],
    ["completed", "Completed"],
    ["cancelled", "Cancelled"],
    ["pending", "Pending"],
  ])("labels meeting %s as %s", (status, label) => {
    expect(meetingStatusMeta(status).label).toBe(label);
  });
});

describe("canChangeMeetingStatus", () => {
  const request = (status: InterviewRequest["status"]) =>
    ({ _id: "r1", status }) as InterviewRequest;

  it("allows changes only for scheduled meetings", () => {
    expect(canChangeMeetingStatus({ status: "scheduled" })).toBe(true);
    expect(canChangeMeetingStatus({ status: "pending" })).toBe(false);
    expect(canChangeMeetingStatus({ status: "completed" })).toBe(false);
    expect(canChangeMeetingStatus({ status: "cancelled" })).toBe(false);
  });

  it("requires an accepted request when it is populated", () => {
    expect(
      canChangeMeetingStatus({ status: "scheduled", requestId: request("accepted") }),
    ).toBe(true);
    expect(
      canChangeMeetingStatus({ status: "scheduled", requestId: request("pending") }),
    ).toBe(false);
    expect(canChangeMeetingStatus({ status: "scheduled", requestId: "r1" })).toBe(
      true,
    );
  });
});

describe("bookkeeperIdentity", () => {
  it("uses the Bookkeeper doc name and its own photo first", () => {
    const bookkeeper: Bookkeeper = {
      _id: "b1",
      firstName: "Sarah",
      lastName: "Chen",
      profilePicture: "https://cdn.example/sarah.jpg",
      userId: { _id: "u1", profilePicture: "https://cdn.example/user.jpg" },
    };
    expect(bookkeeperIdentity(bookkeeper)).toEqual({
      id: "b1",
      name: "Sarah Chen",
      photo: "https://cdn.example/sarah.jpg",
    });
  });

  it("falls back to the populated user", () => {
    const bookkeeper: Bookkeeper = {
      _id: "b2",
      userId: {
        _id: "u2",
        firstName: "James",
        lastName: "Wilson",
        profilePicture: "https://cdn.example/james.jpg",
      },
    };
    expect(bookkeeperIdentity(bookkeeper)).toEqual({
      id: "b2",
      name: "James Wilson",
      photo: "https://cdn.example/james.jpg",
    });
  });

  it("handles an unpopulated id", () => {
    expect(bookkeeperIdentity("b3")).toEqual({
      id: "b3",
      name: "Bookkeeper",
      photo: undefined,
    });
  });
});
