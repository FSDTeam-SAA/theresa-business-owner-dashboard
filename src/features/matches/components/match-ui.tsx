import Image from "next/image";
import { Star } from "lucide-react";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { MetaItem } from "../utils";
import { filledStars } from "../utils";

export const pageBodyClass =
  "mx-auto flex w-full max-w-[1534px] flex-col gap-6 px-4 pt-[31px] pb-10 sm:px-6";

/** White Figma card (no shadow on these frames). */
export const panelClass = "rounded-[8px] bg-white";

export const filledButtonClass =
  "inline-flex h-[53px] cursor-pointer items-center justify-center gap-[10px] rounded-[8px] bg-brand-900 px-6 font-onest text-[16px] leading-[1.2] font-medium whitespace-nowrap text-mist transition-colors hover:bg-brand-800 focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 sm:px-10";

export const outlineButtonClass =
  "inline-flex h-[53px] cursor-pointer items-center justify-center rounded-[8px] border border-brand-800 bg-white px-6 font-onest text-[16px] leading-[1.2] font-medium whitespace-nowrap text-brand-800 transition-colors hover:bg-brand-50 focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:border-grey-200 disabled:text-grey-300 disabled:hover:bg-white sm:px-10";

/** Green "98% Match" / "Matched" badge. */
export function MatchBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex shrink-0 items-center rounded-[99px] border-[0.4px] border-[#075900] bg-[#33ff001a] px-[12.4px] py-[4.4px] font-onest text-[12px] leading-[1.2] font-light whitespace-nowrap text-[#006613]">
      {children}
    </span>
  );
}

/** Why a candidate fits and what the AI could not find evidence for. */
export function AiInsight({
  reasons,
  skillGaps,
}: {
  reasons: string[];
  skillGaps: string[];
}) {
  if (!reasons.length && !skillGaps.length) return null;
  return (
    <div className="flex flex-col gap-2 font-onest text-[14px] leading-[1.5] text-ink">
      {reasons.length ? (
        <div>
          <p className="font-medium">Why this match</p>
          <ul className="list-disc pl-5 font-light">
            {reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {skillGaps.length ? (
        <div>
          <p className="font-medium">Worth checking in the interview</p>
          <ul className="flex flex-wrap gap-2" aria-label="Possible gaps">
            {skillGaps.map((gap) => (
              <li
                key={gap}
                className="rounded-full bg-amber-50 px-3 py-1 text-[13px] text-amber-900"
              >
                {gap}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export function SkillTag({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-center justify-center rounded-[4px] bg-[#b3c7c659] px-3 py-2 font-onest text-[14px] leading-[1.2] text-ink-400">
      {children}
    </li>
  );
}

const META_ICON = {
  location: "/images/dashboard/common/location.svg",
  dot: "/images/dashboard/common/dot.svg",
} as const;

/** Location · languages · experience · availability, each with its Figma icon. */
export function MetaRow({
  items,
  className,
}: {
  items: MetaItem[];
  className?: string;
}) {
  if (!items.length) return null;
  return (
    <ul
      className={cn("flex flex-wrap items-center gap-x-2 gap-y-1", className)}
    >
      {items.map((item) => (
        <li key={item.key} className="flex items-center gap-1">
          <Image src={META_ICON[item.icon]} width={16} height={16} alt="" />
          <span className="font-onest text-[16px] leading-[1.5] font-light text-[#6a6a6a] sm:text-[18px]">
            {item.text}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** 230×174 rounded-8 photo, or a deep-teal initials block when there is none. */
export function BookkeeperPhoto({
  name,
  src,
  className,
}: {
  name: string;
  src?: string;
  className?: string;
}) {
  const box = cn(
    "relative h-[174px] w-full shrink-0 overflow-hidden rounded-[8px] sm:w-[230px]",
    className,
  );
  if (src) {
    return (
      <div className={cn(box, "bg-[#d9d9d9]")}>
        <Image
          src={src}
          alt={`${name}'s photo`}
          fill
          unoptimized
          sizes="230px"
          className="object-cover"
        />
      </div>
    );
  }
  return (
    <div
      role="img"
      aria-label={name}
      className={cn(
        box,
        "flex items-center justify-center bg-brand-900 font-onest text-[48px] font-medium text-brand-50",
      )}
    >
      {initials(name)}
    </div>
  );
}

/** Five 16px stars, 4px apart (Figma 96×16), filled up to the rating. */
export function StarRating({ rating }: { rating: number }) {
  const filled = filledStars(rating);
  return (
    <span
      role="img"
      aria-label={`Rated ${rating} out of 5`}
      className="flex items-center gap-1 text-warning"
    >
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          aria-hidden="true"
          className="size-4"
          strokeWidth={1.5}
          fill={index < filled ? "currentColor" : "none"}
        />
      ))}
    </span>
  );
}
