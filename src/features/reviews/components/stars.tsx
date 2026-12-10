"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { starFills } from "../utils";

const FILLED = "/images/dashboard/reviews/star-filled.svg";
const EMPTY = "/images/dashboard/reviews/star-empty.svg";
const LABELS = ["Poor", "Fair", "Good", "Very good", "Excellent"];

/** Figma star: a 32px slot with the 30.4 × 28.9 glyph pinned to the top. */
function StarGlyph({ filled, size = 32 }: { filled: boolean; size?: number }) {
  const scale = size / 32;
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 justify-center"
      style={{ width: size, height: size }}
    >
      <Image
        src={filled ? FILLED : EMPTY}
        alt=""
        width={30}
        height={29}
        unoptimized
        draggable={false}
        style={{ width: 30.4338 * scale, height: 28.9443 * scale }}
      />
    </span>
  );
}

export function StarDisplay({
  value,
  size = 20,
  className,
}: {
  value: number;
  size?: number;
  className?: string;
}) {
  return (
    <span
      role="img"
      aria-label={`${value.toFixed(1)} out of 5 stars`}
      className={cn("flex items-center gap-1", className)}
    >
      {starFills(value).map((filled, index) => (
        <StarGlyph key={index} filled={filled} size={size} />
      ))}
    </span>
  );
}

/**
 * Required 1–5 rating as a native radio group: arrow keys move between
 * stars, Space/Enter select, and the selection is announced by screen readers.
 */
export function StarRatingInput({
  value,
  onChange,
  name = "rating",
  invalid,
  describedBy,
}: {
  value: number;
  onChange: (value: number) => void;
  name?: string;
  invalid?: boolean;
  describedBy?: string;
}) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  return (
    <fieldset
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className="flex flex-col gap-2"
    >
      <legend className="sr-only">Rating (required)</legend>
      <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
        {LABELS.map((label, index) => {
          const star = index + 1;
          return (
            <label
              key={star}
              onMouseEnter={() => setHover(star)}
              className="cursor-pointer rounded-[4px] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-400"
            >
              <input
                type="radio"
                name={name}
                value={star}
                checked={value === star}
                onChange={() => onChange(star)}
                required
                className="sr-only"
              />
              <span className="sr-only">
                {star} {star === 1 ? "star" : "stars"}, {label}
              </span>
              <StarGlyph filled={star <= shown} />
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
