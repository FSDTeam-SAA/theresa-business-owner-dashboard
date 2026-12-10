"use client";

import { MaskIcon } from "@/components/layout/mask-icon";
import { cn } from "@/lib/utils";
import type { PageMeta } from "@/lib/http";

const CHEVRON = "/images/dashboard/common/chevron-left.svg";

function pageItems(page: number, totalPages: number): (number | "gap")[] {
  if (totalPages <= 5)
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  const pages = new Set([1, 2, 3, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages]
    .filter((value) => value >= 1 && value <= totalPages)
    .sort((a, b) => a - b);
  const items: (number | "gap")[] = [];
  sorted.forEach((value, index) => {
    if (index > 0 && value - sorted[index - 1] > 1) items.push("gap");
    items.push(value);
  });
  return items;
}

const boxBase =
  "flex size-10 shrink-0 items-center justify-center rounded-[4px] border font-poppins text-[16px] leading-[1.2] font-medium transition-colors";

/** Figma pagination: "Showing 1 to 5 of 12 results" + numbered boxes. */
export function Pagination({
  meta,
  onPageChange,
  className,
}: {
  meta: PageMeta;
  onPageChange: (page: number) => void;
  className?: string;
}) {
  const totalPages = Math.max(
    1,
    meta.totalPages ?? Math.ceil(meta.total / Math.max(meta.limit, 1)),
  );
  const page = Math.min(Math.max(meta.page, 1), totalPages);
  const from = meta.total === 0 ? 0 : (page - 1) * meta.limit + 1;
  const to = Math.min(page * meta.limit, meta.total);

  return (
    <nav
      aria-label="Pagination"
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <p className="font-poppins text-[16px] leading-[1.2] text-[#9f9f9f]">
        Showing {from} to {to} of {meta.total} results
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-label="Previous page"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className={cn(
            boxBase,
            "border-[#8e938f] text-[#8e938f] enabled:cursor-pointer enabled:hover:bg-brand-50 disabled:opacity-60",
          )}
        >
          <MaskIcon src={CHEVRON} size={18} />
        </button>
        {pageItems(page, totalPages).map((item, index) =>
          item === "gap" ? (
            <span
              key={`gap-${index}`}
              className={cn(boxBase, "border-muted-text text-muted-text")}
            >
              ...
            </span>
          ) : (
            <button
              key={item}
              type="button"
              aria-current={item === page ? "page" : undefined}
              onClick={() => onPageChange(item)}
              className={cn(
                boxBase,
                "cursor-pointer",
                item === page
                  ? "border-brand-900 bg-brand-900 text-white"
                  : "border-muted-text text-muted-text hover:bg-brand-50",
              )}
            >
              {item}
            </button>
          ),
        )}
        <button
          type="button"
          aria-label="Next page"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className={cn(
            boxBase,
            "border-muted-text text-muted-text enabled:cursor-pointer enabled:hover:bg-brand-50 disabled:opacity-60",
          )}
        >
          <MaskIcon src={CHEVRON} size={18} className="rotate-180" />
        </button>
      </div>
    </nav>
  );
}
