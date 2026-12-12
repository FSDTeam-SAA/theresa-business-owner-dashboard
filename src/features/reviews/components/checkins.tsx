"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/http";
import { useDueReviews, useSubmitCheckin, type DueReview } from "../api";

const LABEL = {
  "30_day": "30-day check-in",
  "90_day": "90-day check-in",
  final: "Final review",
} as const;
const DIMENSIONS = [
  ["communication", "Communication"],
  ["accuracy", "Accuracy"],
  ["timeliness", "Timeliness"],
  ["expertise", "Expertise"],
] as const;
type Dim = (typeof DIMENSIONS)[number][0];

function Stars({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          onClick={() => onChange(n)}
          className={`cursor-pointer text-[24px] leading-none ${n <= value ? "text-[#f59e0b]" : "text-[#cbd5d5]"}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

function Checkin({ due }: { due: DueReview }) {
  const id = useId();
  const submit = useSubmitCheckin();
  const [rating, setRating] = useState(0);
  const [dims, setDims] = useState<Partial<Record<Dim, number>>>({});
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async () => {
    setError(null);
    try {
      await submit.mutateAsync({
        engagementId: due.engagementId,
        cycle: due.cycle,
        rating,
        comment: comment.trim(),
        ratings: Object.keys(dims).length ? dims : undefined,
      });
    } catch (e) {
      setError(getErrorMessage(e, "Could not submit your review."));
    }
  };

  return (
    <li className="flex flex-col gap-4 rounded-[12px] border border-[#e6e7e6] bg-white p-4 sm:p-5">
      <div>
        <h3 className="font-onest text-[18px] font-medium text-ink">
          {LABEL[due.cycle]}
        </h3>
        <p className="font-onest text-[14px] text-grey-200">
          Project: {due.projectTitle ?? "Untitled project"}
        </p>
      </div>
      <div className="flex flex-col gap-1">
        <span className="font-onest text-[14px] text-grey-200">
          Overall rating
        </span>
        <Stars
          label={`Overall rating for ${LABEL[due.cycle]}`}
          value={rating}
          onChange={setRating}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {DIMENSIONS.map(([k, l]) => (
          <div key={k} className="flex flex-col gap-1">
            <span className="font-onest text-[13px] text-grey-200">
              {l} (optional)
            </span>
            <Stars
              label={`${l} rating`}
              value={dims[k] ?? 0}
              onChange={(n) => setDims((d) => ({ ...d, [k]: n }))}
            />
          </div>
        ))}
      </div>
      <label
        htmlFor={`${id}-c`}
        className="font-onest text-[14px] text-grey-200"
      >
        Comments
      </label>
      <textarea
        id={`${id}-c`}
        aria-label="Comments"
        rows={3}
        maxLength={2000}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        className="rounded-[8px] border border-[#d5e4e3] p-3 font-onest text-[14px] outline-none focus:border-brand-400"
      />
      {error && (
        <p role="alert" className="font-onest text-[14px] text-red-600">
          {error}
        </p>
      )}
      <Button
        className="self-start"
        disabled={rating === 0 || !comment.trim() || submit.isPending}
        onClick={() => void onSubmit()}
      >
        {submit.isPending ? "Submitting…" : "Submit review"}
      </Button>
    </li>
  );
}

/** Reviews the API says are open now: the 30- and 90-day check-ins while a project runs. */
export function ReviewCheckins() {
  const { data } = useDueReviews();
  // Final reviews already have their own table below; only list the check-ins here.
  const due = (data ?? []).filter((d) => d.cycle !== "final");
  if (!due.length) return null;
  return (
    <section aria-labelledby="checkins-title" className="flex flex-col gap-3">
      <h2
        id="checkins-title"
        className="font-onest text-[22px] font-medium text-ink"
      >
        Project check-ins
      </h2>
      <ul className="flex flex-col gap-4">
        {due.map((d) => (
          <Checkin key={`${d.engagementId}-${d.cycle}`} due={d} />
        ))}
      </ul>
    </section>
  );
}
