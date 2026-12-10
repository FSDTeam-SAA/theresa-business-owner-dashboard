import type { Engagement, EngagementStatus } from "@/types/domain";
import {
  awaitingPaymentEngagements,
  canDecline,
  canOwnerSign,
  contractHeaderBadge,
  contractPeriod,
  contractStatusPill,
  isHttpsUrl,
  paginate,
  paidEngagements,
  scopeStatusPill,
  signingEngagements,
} from "./utils";

function engagement(
  _id: string,
  status: EngagementStatus,
  extra: Partial<Engagement> = {},
): Engagement {
  return {
    _id,
    status,
    paymentStatus: "unpaid",
    businessId: "owner",
    bookkeeperId: "bookkeeper",
    projectDetails: "",
    projectValueCents: 240000,
    platformFeeCents: 24000,
    currency: "usd",
    createdAt: "2026-08-10T00:00:00.000Z",
    ...extra,
  };
}

const all = [
  engagement("a", "contacted"),
  engagement("b", "bookkeeper_signed"),
  engagement("c", "awaiting_payment"),
  engagement("d", "active", { paymentStatus: "paid", paidAt: "2026-08-01T00:00:00Z" }),
  engagement("e", "completed", { paymentStatus: "paid", paidAt: "2026-09-01T00:00:00Z" }),
  engagement("f", "cancelled"),
];

describe("contract status pills", () => {
  it.each([
    ["contacted", "Pending Signature", "text-[#d3b300]"],
    ["bookkeeper_signed", "Sign", "text-[#609dcf]"],
    ["awaiting_payment", "Awaiting Payment", "text-[#d3b300]"],
    ["active", "Active", "text-[#45845d]"],
    ["completed", "Completed", "text-brand-400"],
    ["cancelled", "Cancelled", "text-[#dc2626]"],
  ])("maps %s to the %s pill", (status, label, colour) => {
    const pill = contractStatusPill(status as EngagementStatus);
    expect(pill.label).toBe(label);
    expect(pill.className).toContain(colour);
  });

  it("falls back to a readable label for unknown statuses", () => {
    expect(contractStatusPill("on_hold").label).toBe("on hold");
  });

  it("uses the Figma 'In Progress' badge for active contracts", () => {
    expect(contractHeaderBadge("active")).toEqual({
      label: "In Progress",
      className: "bg-[#f9ece7] text-[#ce673d]",
    });
  });

  it.each([
    ["complete", "Complete"],
    ["Completed", "Complete"],
    ["in progress", "In Progress"],
    ["in_progress", "In Progress"],
    [undefined, "Pending"],
    ["blocked", "Pending"],
  ])("maps scope status %s to %s", (status, label) => {
    expect(scopeStatusPill(status).label).toBe(label);
  });
});

describe("engagement filters", () => {
  it("lists contracts that still need signatures", () => {
    expect(signingEngagements(all).map((item) => item._id)).toEqual(["a", "b"]);
  });

  it("lists unpaid contracts awaiting the platform fee", () => {
    expect(awaitingPaymentEngagements(all).map((item) => item._id)).toEqual(["c"]);
    expect(
      awaitingPaymentEngagements([
        engagement("x", "awaiting_payment", { paymentStatus: "paid" }),
      ]),
    ).toEqual([]);
  });

  it("lists paid contracts, most recent payment first", () => {
    expect(paidEngagements(all).map((item) => item._id)).toEqual(["e", "d"]);
  });

  it("handles a missing list", () => {
    expect(signingEngagements(undefined)).toEqual([]);
    expect(paidEngagements()).toEqual([]);
  });

  it("lets the owner sign only after the bookkeeper", () => {
    expect(canOwnerSign({ status: "bookkeeper_signed" })).toBe(true);
    expect(canOwnerSign({ status: "contacted" })).toBe(false);
    expect(canOwnerSign({ status: "awaiting_payment" })).toBe(false);
  });

  it("allows declining only before both parties signed", () => {
    expect(canDecline({ status: "contacted" })).toBe(true);
    expect(canDecline({ status: "bookkeeper_signed" })).toBe(true);
    expect(canDecline({ status: "awaiting_payment" })).toBe(false);
    expect(canDecline({ status: "active" })).toBe(false);
  });
});

describe("helpers", () => {
  it("formats the contract period or a dash", () => {
    expect(contractPeriod("2026-08-10T12:00:00", "2026-08-17T12:00:00")).toBe(
      "Aug 10 – Aug 17",
    );
    expect(contractPeriod("2026-08-10", undefined)).toBe("—");
    expect(contractPeriod("not a date", "2026-08-17")).toBe("—");
  });

  it("accepts only https links", () => {
    expect(isHttpsUrl("https://meet.google.com/abc")).toBe(true);
    expect(isHttpsUrl("http://meet.google.com/abc")).toBe(false);
    expect(isHttpsUrl("javascript:alert(1)")).toBe(false);
    expect(isHttpsUrl("meet.google.com/abc")).toBe(false);
    expect(isHttpsUrl(undefined)).toBe(false);
  });

  it("pages a list on the client and clamps the page", () => {
    const list = Array.from({ length: 12 }, (_, index) => index);
    expect(paginate(list, 1, 5)).toEqual({
      items: [0, 1, 2, 3, 4],
      meta: { page: 1, limit: 5, total: 12, totalPages: 3 },
    });
    expect(paginate(list, 3, 5).items).toEqual([10, 11]);
    expect(paginate(list, 9, 5).meta.page).toBe(3);
    expect(paginate([], 1, 5).meta).toEqual({
      page: 1,
      limit: 5,
      total: 0,
      totalPages: 1,
    });
  });
});
