"use client";

import { toast } from "sonner";
import { getErrorMessage } from "@/lib/http";
import { cn } from "@/lib/utils";
import { useShortlist, useToggleShortlist } from "./api";

/** Save a bookkeeper to, or remove them from, the owner's shortlist. */
export function SaveToShortlist({
  id,
  name,
  className,
}: {
  id: string;
  name: string;
  className?: string;
}) {
  const { data } = useShortlist();
  const toggle = useToggleShortlist();
  const saved = (data ?? []).some((s) => s.bookkeeperId === id);
  return (
    <button
      type="button"
      aria-pressed={saved}
      disabled={toggle.isPending}
      onClick={() =>
        toggle.mutate(
          { id, saved },
          {
            onSuccess: () =>
              toast.success(
                saved
                  ? `${name} removed from your shortlist`
                  : `${name} saved to your shortlist`,
              ),
            onError: (e) =>
              toast.error(
                getErrorMessage(e, "Could not update your shortlist."),
              ),
          },
        )
      }
      className={cn(className)}
    >
      {saved ? "Saved ✓" : "Save"}
      <span className="sr-only">
        {" "}
        {name} {saved ? "(remove from shortlist)" : "to shortlist"}
      </span>
    </button>
  );
}
