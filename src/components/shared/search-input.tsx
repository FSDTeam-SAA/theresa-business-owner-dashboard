"use client";

import { useEffect, useState } from "react";
import { MaskIcon } from "@/components/layout/mask-icon";
import { cn } from "@/lib/utils";

/** Figma search field (rounded-12, teal hairline border, soft shadow). Debounced. */
export function SearchInput({
  value,
  onChange,
  placeholder,
  label = "Search",
  delay = 350,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label?: string;
  delay?: number;
  className?: string;
}) {
  const [draft, setDraft] = useState(value);
  const [committed, setCommitted] = useState(value);

  // Adopt external resets (e.g. "clear filters") without an effect.
  if (value !== committed) {
    setCommitted(value);
    setDraft(value);
  }

  useEffect(() => {
    if (draft.trim() === value) return;
    const timer = setTimeout(() => onChange(draft.trim()), delay);
    return () => clearTimeout(timer);
  }, [draft, value, delay, onChange]);

  return (
    <label
      className={cn(
        "flex h-[52px] w-full items-center gap-2 overflow-hidden rounded-[12px] border border-brand-900/20 p-4 shadow-[1px_4px_8px_0px_rgba(0,0,0,0.12)] focus-within:border-brand-900/60",
        className,
      )}
    >
      <MaskIcon
        src="/images/dashboard/common/search.svg"
        size={20}
        className="text-[#54595e]"
      />
      <span className="sr-only">{label}</span>
      <input
        type="search"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder={placeholder}
        maxLength={120}
        className="min-w-0 flex-1 bg-transparent font-onest text-[16px] leading-[1.2] text-ink outline-none placeholder:text-[#54595e]"
      />
    </label>
  );
}
