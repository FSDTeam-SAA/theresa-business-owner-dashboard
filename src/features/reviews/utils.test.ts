import { AxiosError, AxiosHeaders } from "axios";
import type { Engagement } from "@/types/domain";
import { reviewSchema } from "./schema";
import {
  completedEngagements,
  isAlreadyReviewedError,
  markEngagementReviewed,
  parseReviewedIds,
  readReviewedRaw,
  REVIEWED_STORAGE_KEY,
  starFills,
} from "./utils";

function axiosError(status: number, message: string) {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError(message, "ERR", config, null, {
    status,
    statusText: "",
    headers: {},
    config,
    data: { message },
  });
}

function engagement(
  id: string,
  status: Engagement["status"],
  completedAt?: string,
) {
  return {
    _id: id,
    status,
    completedAt,
    createdAt: "2026-01-01T00:00:00Z",
  } as Engagement;
}

beforeEach(() => localStorage.clear());

describe("reviewed engagements store", () => {
  it("parses only string ids and tolerates bad JSON", () => {
    expect([...parseReviewedIds('["a", 3, "", "b"]')]).toEqual(["a", "b"]);
    expect(parseReviewedIds("{not json").size).toBe(0);
    expect(parseReviewedIds('{"a":1}').size).toBe(0);
  });

  it("records each engagement once and notifies listeners", () => {
    const listener = jest.fn();
    window.addEventListener("owner-reviewed-engagements-change", listener);
    markEngagementReviewed("e1");
    markEngagementReviewed("e1");
    markEngagementReviewed("e2");
    window.removeEventListener("owner-reviewed-engagements-change", listener);
    expect(JSON.parse(localStorage.getItem(REVIEWED_STORAGE_KEY)!)).toEqual([
      "e1",
      "e2",
    ]);
    expect(readReviewedRaw()).toContain("e2");
    expect(listener).toHaveBeenCalledTimes(2);
  });
});

describe("completedEngagements", () => {
  it("keeps completed contracts, most recently completed first", () => {
    const list = [
      engagement("a", "completed", "2026-02-01T00:00:00Z"),
      engagement("b", "active"),
      engagement("c", "completed", "2026-03-01T00:00:00Z"),
    ];
    expect(completedEngagements(list).map((e) => e._id)).toEqual(["c", "a"]);
    expect(completedEngagements(undefined)).toEqual([]);
  });
});

describe("isAlreadyReviewedError", () => {
  it("only treats the duplicate-review 409 as reviewed", () => {
    expect(
      isAlreadyReviewedError(
        axiosError(409, "You already reviewed this engagement"),
      ),
    ).toBe(true);
    expect(
      isAlreadyReviewedError(
        axiosError(409, "Complete the engagement before reviewing"),
      ),
    ).toBe(false);
    expect(isAlreadyReviewedError(axiosError(400, "already reviewed"))).toBe(
      false,
    );
  });
});

describe("reviewSchema", () => {
  it("requires a 1–5 rating and a trimmed comment", () => {
    expect(
      reviewSchema.safeParse({ rating: 0, comment: "Great" }).success,
    ).toBe(false);
    expect(reviewSchema.safeParse({ rating: 5, comment: "   " }).success).toBe(
      false,
    );
    expect(
      reviewSchema.parse({ rating: 4, comment: "  Great work  " }),
    ).toEqual({
      rating: 4,
      comment: "Great work",
    });
  });
});

it("rounds averages to whole stars", () => {
  expect(starFills(3.6)).toEqual([true, true, true, true, false]);
  expect(starFills(0)).toEqual([false, false, false, false, false]);
  expect(starFills(9)).toEqual([true, true, true, true, true]);
});
