import { format, isValid, parseISO } from "date-fns";
import { z } from "zod";
import { asRef, fullName, refId } from "@/lib/format";
import type { PageMeta, Paginated } from "@/lib/http";
import type {
  Bookkeeper,
  BookkeeperMatch,
  Engagement,
  Id,
  InterviewRequest,
  InterviewRequestInput,
  Review,
  UserRef,
} from "@/types/domain";

export const MAX_CARD_TAGS = 4;

/** Only absolute https URLs are rendered as images or links. */
export function safeHttpsUrl(value?: string | null) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

export function clean(values: (string | undefined | null)[]) {
  return values
    .map((value) => value?.trim())
    .filter((value): value is string => Boolean(value));
}

export function bookkeeperName(bookkeeper: Bookkeeper) {
  return fullName(bookkeeper, "Bookkeeper");
}

/** The bookkeeper's own photo, falling back to the linked User's photo. */
export function bookkeeperPhoto(bookkeeper: Bookkeeper) {
  return safeHttpsUrl(
    bookkeeper.profilePicture ??
      asRef<UserRef>(bookkeeper.userId)?.profilePicture,
  );
}

/** "Sydney, NSW" — omits whichever part is missing. */
export function formatLocation(bookkeeper: Pick<Bookkeeper, "city" | "state">) {
  return clean([bookkeeper.city, bookkeeper.state]).join(", ");
}

export type MetaItem = { key: string; icon: "location" | "dot"; text: string };

/** Figma meta row: location · languages · "8yr exp" · availability. */
export function metaItems(bookkeeper: Bookkeeper): MetaItem[] {
  const items: MetaItem[] = [];
  const location = formatLocation(bookkeeper);
  if (location)
    items.push({ key: "location", icon: "location", text: location });
  const languages = clean(bookkeeper.languages ?? []);
  if (languages.length)
    items.push({ key: "languages", icon: "dot", text: languages.join(" · ") });
  if (
    typeof bookkeeper.yearsOfExperience === "number" &&
    Number.isFinite(bookkeeper.yearsOfExperience) &&
    bookkeeper.yearsOfExperience >= 0
  )
    items.push({
      key: "experience",
      icon: "dot",
      text: `${bookkeeper.yearsOfExperience}yr exp`,
    });
  const working = [
    ...new Set(clean([bookkeeper.availability, bookkeeper.workArrangement])),
  ];
  if (working.length)
    items.push({ key: "availability", icon: "dot", text: working.join(" · ") });
  return items;
}

/** Skills, falling back to the bookkeeping services they selected. */
export function bookkeeperSkills(bookkeeper: Bookkeeper) {
  const skills = clean(bookkeeper.skills ?? []);
  return [
    ...new Set(
      skills.length ? skills : clean(bookkeeper.bookkeepingselect ?? []),
    ),
  ];
}

export function limitTags(tags: string[], max = MAX_CARD_TAGS) {
  return { visible: tags.slice(0, max), extra: Math.max(0, tags.length - max) };
}

export function clampScore(score: number) {
  if (!Number.isFinite(score)) return 0;
  return Math.round(Math.min(100, Math.max(0, score)));
}

export type MatchCardModel = {
  id: Id;
  userId: Id;
  name: string;
  photo?: string;
  score: number;
  tags: string[];
  extraTags: number;
  meta: MetaItem[];
  matchedOn: string[];
  reasons: string[];
  skillGaps: string[];
};

/** The score to show: the AI's fit score when it ranked this candidate, else the rule score. */
export function displayScore(match?: BookkeeperMatch | null) {
  if (!match) return undefined;
  return clampScore(match.ai ? match.ai.score : match.matchScore);
}

export function toCardModel(match: BookkeeperMatch): MatchCardModel {
  const { bookkeeper } = match;
  const { visible, extra } = limitTags(bookkeeperSkills(bookkeeper));
  return {
    id: bookkeeper._id,
    userId: refId(bookkeeper.userId),
    name: bookkeeperName(bookkeeper),
    photo: bookkeeperPhoto(bookkeeper),
    score: displayScore(match) ?? 0,
    tags: visible,
    extraTags: extra,
    meta: metaItems(bookkeeper),
    matchedOn: clean(match.matchedOn ?? []),
    reasons: clean(match.ai?.reasons ?? []),
    skillGaps: clean(match.ai?.skillGaps ?? []),
  };
}

const ACTIVE_REQUEST = new Set(["pending", "accepted"]);

/** Bookkeeper doc ids that already have a pending or accepted request. */
export function activeRequestIds(requests: InterviewRequest[] = []) {
  const ids = new Set<Id>();
  for (const request of requests) {
    if (!ACTIVE_REQUEST.has(request.status)) continue;
    const id = refId(request.bookkeeperId);
    if (id) ids.add(id);
  }
  return ids;
}

/** The active engagement with this bookkeeper (matched on the User id). */
export function findActiveEngagement(
  engagements: Engagement[] = [],
  bookkeeperUserId?: Id,
) {
  if (!bookkeeperUserId) return undefined;
  return engagements.find(
    (engagement) =>
      engagement.status === "active" &&
      refId(engagement.bookkeeperId) === bookkeeperUserId,
  );
}

/** Looks the candidate up across every cached match-list page. */
export function findCachedMatch(
  pages: (Paginated<BookkeeperMatch> | undefined)[],
  bookkeeperId: Id,
) {
  for (const page of pages) {
    if (!Array.isArray(page?.data)) continue;
    const match = page.data.find(
      (item) => item?.bookkeeper?._id === bookkeeperId,
    );
    if (match) return match;
  }
  return undefined;
}

/** Total candidate count from any cached, unfiltered match-list page. */
export function cachedMatchTotal(
  entries: { params?: { searchTerm?: string }; meta?: PageMeta }[],
) {
  const entry = entries.find(
    (item) => typeof item.meta?.total === "number" && !item.params?.searchTerm,
  );
  return entry?.meta?.total;
}

export function matchesSubtitle(total?: number) {
  return typeof total === "number"
    ? `${total} AI-matched candidates · Ranked by compatibility score`
    : "Ranked by compatibility score";
}

/** "March 2025" for review cards. */
export function reviewMonth(value?: string) {
  if (!value) return "";
  const date = parseISO(value);
  return isValid(date) ? format(date, "MMMM yyyy") : "";
}

export function reviewerLine(review: Review) {
  const reviewer = asRef<UserRef>(review.reviewerId);
  const project =
    typeof review.engagementId === "object"
      ? review.engagementId.projectTitle?.trim()
      : undefined;
  return clean([reviewer ? fullName(reviewer, "") : undefined, project]).join(
    ", ",
  );
}

/** Whole stars filled for a 1–5 rating (rounded to the nearest star). */
export function filledStars(rating: number) {
  if (!Number.isFinite(rating)) return 0;
  return Math.min(5, Math.max(0, Math.round(rating)));
}

/* ---------------------------- Request form ---------------------------- */

/** Local calendar date as `yyyy-MM-dd` (the value format of `<input type=date>`). */
export function todayDateString(now = new Date()) {
  return format(now, "yyyy-MM-dd");
}

const AMOUNT = /^\d{1,9}(\.\d{1,2})?$/;

export function createRequestSchema(today = todayDateString()) {
  return z.object({
    projectTitle: z
      .string()
      .trim()
      .max(200, "Project title must be 200 characters or fewer"),
    projectValue: z
      .string()
      .trim()
      .refine((value) => value === "" || AMOUNT.test(value), {
        message: "Enter a valid amount in dollars, e.g. 2400",
      }),
    deadline: z
      .string()
      .trim()
      .refine((value) => value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value), {
        message: "Enter a valid date",
      })
      .refine((value) => value === "" || value >= today, {
        message: "Deadline cannot be in the past",
      }),
    note: z.string().trim().max(2000, "Note must be 2000 characters or fewer"),
  });
}

export type RequestFormValues = z.infer<ReturnType<typeof createRequestSchema>>;

export const emptyRequestForm: RequestFormValues = {
  projectTitle: "",
  projectValue: "",
  deadline: "",
  note: "",
};

/** Sends only the keys the owner filled in (deadline as local-midnight ISO). */
export function buildRequestPayload(values: RequestFormValues) {
  const payload: InterviewRequestInput = {};
  const title = values.projectTitle.trim();
  if (title) payload.projectTitle = title;
  const amount = values.projectValue.trim();
  if (amount) payload.projectValue = Number(amount);
  const deadline = values.deadline.trim();
  if (deadline) {
    const [year, month, day] = deadline.split("-").map(Number);
    payload.deadline = new Date(year, month - 1, day).toISOString();
  }
  const note = values.note.trim();
  if (note) payload.note = note;
  return payload;
}
