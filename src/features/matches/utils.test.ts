import type {
  Bookkeeper,
  BookkeeperMatch,
  Engagement,
  InterviewRequest,
  Review,
} from "@/types/domain";
import {
  activeRequestIds,
  bookkeeperPhoto,
  buildRequestPayload,
  cachedMatchTotal,
  createRequestSchema,
  displayScore,
  emptyRequestForm,
  filledStars,
  findActiveEngagement,
  findCachedMatch,
  formatLocation,
  matchesSubtitle,
  metaItems,
  reviewMonth,
  reviewerLine,
  safeHttpsUrl,
  toCardModel,
} from "./utils";

const bookkeeper: Bookkeeper = {
  _id: "bk1",
  userId: { _id: "u1", profilePicture: "https://res.cloudinary.com/x/u1.jpg" },
  firstName: "Sarah",
  lastName: "Chen",
  city: "Sydney",
  state: "NSW",
  languages: ["English", "Mandarin"],
  yearsOfExperience: 8,
  availability: "Full-time",
  workArrangement: "Remote",
  skills: ["A", "B", "C", "D", "E", "F"],
  bookkeepingselect: ["Payroll"],
};

describe("toCardModel", () => {
  it("maps a match into the Figma card model", () => {
    const match: BookkeeperMatch = {
      bookkeeper,
      matchScore: 97.6,
      matchedOn: ["industry", " language "],
    };
    expect(toCardModel(match)).toEqual({
      id: "bk1",
      userId: "u1",
      name: "Sarah Chen",
      photo: "https://res.cloudinary.com/x/u1.jpg",
      score: 98,
      tags: ["A", "B", "C", "D"],
      extraTags: 2,
      meta: [
        { key: "location", icon: "location", text: "Sydney, NSW" },
        { key: "languages", icon: "dot", text: "English · Mandarin" },
        { key: "experience", icon: "dot", text: "8yr exp" },
        { key: "availability", icon: "dot", text: "Full-time · Remote" },
      ],
      matchedOn: ["industry", "language"],
      reasons: [],
      skillGaps: [],
    });
  });

  it("falls back to bookkeeping services and omits missing meta", () => {
    const card = toCardModel({
      bookkeeper: {
        _id: "bk2",
        bookkeepingselect: ["Payroll", "Payroll"],
        city: "Perth",
      },
      matchScore: 140,
      matchedOn: [],
    });
    expect(card.name).toBe("Bookkeeper");
    expect(card.tags).toEqual(["Payroll"]);
    expect(card.extraTags).toBe(0);
    expect(card.score).toBe(100);
    expect(card.photo).toBeUndefined();
    expect(card.userId).toBe("");
    expect(card.meta).toEqual([
      { key: "location", icon: "location", text: "Perth" },
    ]);
  });
});

describe("formatting helpers", () => {
  it("formats location parts", () => {
    expect(formatLocation({ city: " Sydney ", state: "NSW" })).toBe(
      "Sydney, NSW",
    );
    expect(formatLocation({ state: "VIC" })).toBe("VIC");
    expect(formatLocation({})).toBe("");
  });

  it("keeps a zero-year experience but drops invalid numbers", () => {
    expect(metaItems({ _id: "x", yearsOfExperience: 0 })).toEqual([
      { key: "experience", icon: "dot", text: "0yr exp" },
    ]);
    expect(metaItems({ _id: "x", yearsOfExperience: Number.NaN })).toEqual([]);
  });

  it("only accepts https URLs", () => {
    expect(safeHttpsUrl("https://a.com/f.pdf")).toBe("https://a.com/f.pdf");
    expect(safeHttpsUrl("http://a.com/f.pdf")).toBeUndefined();
    expect(safeHttpsUrl("javascript:alert(1)")).toBeUndefined();
    expect(safeHttpsUrl("/relative")).toBeUndefined();
    expect(safeHttpsUrl(undefined)).toBeUndefined();
  });

  it("prefers the bookkeeper photo over the user photo", () => {
    expect(
      bookkeeperPhoto({
        ...bookkeeper,
        profilePicture: "https://cdn.x/own.jpg",
      }),
    ).toBe("https://cdn.x/own.jpg");
    expect(bookkeeperPhoto({ _id: "x", userId: "u9" })).toBeUndefined();
  });

  it("builds the header subtitle", () => {
    expect(matchesSubtitle(18)).toBe(
      "18 AI-matched candidates · Ranked by compatibility score",
    );
    expect(matchesSubtitle(undefined)).toBe("Ranked by compatibility score");
  });

  it("formats reviews", () => {
    const review: Review = {
      _id: "r1",
      engagementId: { _id: "e1", projectTitle: "Halcyon Home" },
      reviewerId: { _id: "u2", firstName: "Ana", lastName: "Lee" },
      revieweeId: "u1",
      rating: 4.4,
      comment: "Great",
      createdAt: "2025-03-14T10:00:00.000Z",
    };
    expect(reviewerLine(review)).toBe("Ana Lee, Halcyon Home");
    expect(
      reviewerLine({ ...review, reviewerId: "u2", engagementId: "e1" }),
    ).toBe("");
    expect(reviewMonth(review.createdAt)).toBe("March 2025");
    expect(reviewMonth("nope")).toBe("");
    expect(filledStars(4.4)).toBe(4);
    expect(filledStars(4.5)).toBe(5);
    expect(filledStars(9)).toBe(5);
  });
});

describe("lookups", () => {
  it("collects bookkeepers with pending or accepted requests", () => {
    const requests = [
      { _id: "1", bookkeeperId: { _id: "a" }, status: "pending" },
      { _id: "2", bookkeeperId: "b", status: "accepted" },
      { _id: "3", bookkeeperId: { _id: "c" }, status: "rejected" },
    ] as InterviewRequest[];
    expect([...activeRequestIds(requests)].sort()).toEqual(["a", "b"]);
    expect(activeRequestIds(undefined).size).toBe(0);
  });

  it("finds only an active engagement with the candidate's user id", () => {
    const engagements = [
      { _id: "e1", bookkeeperId: { _id: "u1" }, status: "completed" },
      { _id: "e2", bookkeeperId: { _id: "u2" }, status: "active" },
      { _id: "e3", bookkeeperId: "u1", status: "active" },
    ] as Engagement[];
    expect(findActiveEngagement(engagements, "u1")?._id).toBe("e3");
    expect(findActiveEngagement(engagements, "u9")).toBeUndefined();
    expect(findActiveEngagement(engagements, "")).toBeUndefined();
  });

  it("reads match info from cached pages", () => {
    const meta = { page: 1, limit: 5, total: 12 };
    const page = {
      data: [{ bookkeeper, matchScore: 90, matchedOn: [] }],
      meta,
    };
    expect(findCachedMatch([undefined, page], "bk1")?.matchScore).toBe(90);
    expect(findCachedMatch([page], "nope")).toBeUndefined();
    expect(
      cachedMatchTotal([
        { params: { searchTerm: "syd" }, meta: { ...meta, total: 1 } },
        { params: {}, meta },
      ]),
    ).toBe(12);
    expect(cachedMatchTotal([])).toBeUndefined();
  });
});

describe("request form", () => {
  const schema = createRequestSchema("2026-12-10");

  it("accepts an empty form and sends an empty body", () => {
    const parsed = schema.parse(emptyRequestForm);
    expect(buildRequestPayload(parsed)).toEqual({});
  });

  it("sends only the filled keys with typed values", () => {
    const parsed = schema.parse({
      projectTitle: "  Shopify setup ",
      projectValue: "2400.50",
      deadline: "2026-12-31",
      note: "",
    });
    const payload = buildRequestPayload(parsed);
    expect(payload).toEqual({
      projectTitle: "Shopify setup",
      projectValue: 2400.5,
      deadline: new Date(2026, 11, 31).toISOString(),
    });
    expect(payload).not.toHaveProperty("note");
  });

  it("rejects past deadlines, bad amounts and long text", () => {
    const result = schema.safeParse({
      projectTitle: "x".repeat(201),
      projectValue: "-5",
      deadline: "2026-12-09",
      note: "y".repeat(2001),
    });
    expect(result.success).toBe(false);
    const fields = result.error?.issues.map((issue) => issue.path[0]);
    expect(fields).toEqual(
      expect.arrayContaining([
        "projectTitle",
        "projectValue",
        "deadline",
        "note",
      ]),
    );
  });

  it("allows today as the deadline", () => {
    expect(
      schema.safeParse({ ...emptyRequestForm, deadline: "2026-12-10" }).success,
    ).toBe(true);
  });
});

describe("AI match info", () => {
  const base: BookkeeperMatch = {
    bookkeeper,
    matchScore: 55,
    matchedOn: ["Industry experience"],
  };

  it("shows the AI fit score and explanations when the AI ranked the candidate", () => {
    const card = toCardModel({
      ...base,
      ai: {
        score: 88,
        reasons: ["Six years with retail clients", "  "],
        skillGaps: ["No payroll experience listed"],
      },
    });
    expect(card.score).toBe(88);
    expect(card.reasons).toEqual(["Six years with retail clients"]);
    expect(card.skillGaps).toEqual(["No payroll experience listed"]);
  });

  it("falls back to the rule score when the AI did not rank the candidate", () => {
    const card = toCardModel({ ...base, ai: null });
    expect(card.score).toBe(55);
    expect(card.reasons).toEqual([]);
    expect(displayScore(base)).toBe(55);
    expect(displayScore(undefined)).toBeUndefined();
  });
});
