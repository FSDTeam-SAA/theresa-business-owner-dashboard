"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { getErrorMessage } from "@/lib/http";
import type { Engagement, Milestone } from "@/types/domain";
import { useMilestoneActions } from "./api";

const LABEL: Record<Milestone["status"], string> = {
  pending: "Pending",
  in_progress: "In progress",
  done: "Done",
};
const box = "flex flex-col gap-4 rounded-[12px] bg-white p-5";
const input =
  "h-10 w-full rounded-[8px] border border-[#d5e4e3] bg-white px-3 text-[14px] outline-none focus:border-brand-400";

/** Plan and track project milestones. Editable only while the project is active. */
export function MilestonesPanel({ engagement }: { engagement: Engagement }) {
  const actions = useMilestoneActions(engagement._id);
  const items = engagement.milestones ?? [];
  const active = engagement.status === "active";
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const done = items.filter((m) => m.status === "done").length;

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setError(null);
    try {
      await fn();
      if (ok) toast.success(ok);
    } catch (e) {
      setError(getErrorMessage(e, "That change didn't go through."));
    }
  };

  return (
    <section aria-labelledby="milestones-title" className={box}>
      <div className="flex items-center justify-between gap-3">
        <h2
          id="milestones-title"
          className="font-onest text-[24px] leading-[1.2] font-medium text-ink"
        >
          Milestones
        </h2>
        {items.length > 0 && (
          <span className="font-onest text-[14px] text-grey-200">
            {done} of {items.length} done
          </span>
        )}
      </div>
      {error && (
        <p role="alert" className="font-onest text-[14px] text-red-600">
          {error}
        </p>
      )}

      {items.length === 0 ? (
        <p className="font-onest text-[14px] font-light text-grey-200">
          {active
            ? "Break the project into milestones so you and your bookkeeper can track progress."
            : "No milestones were added to this project."}
        </p>
      ) : (
        <ul className="flex flex-col">
          {items.map((m) => (
            <li
              key={m._id}
              className="flex flex-col gap-2 border-b border-[#f2f2f2] py-3 first:pt-0 last:border-b-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="font-onest text-[17px] text-ink">{m.title}</p>
                <p className="font-onest text-[13px] text-grey-200">
                  {m.dueDate ? `Due ${formatDate(m.dueDate)}` : "No due date"}
                  {m.completedAt
                    ? ` · Completed ${formatDate(m.completedAt)}`
                    : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {active ? (
                  <>
                    <select
                      aria-label={`Status of ${m.title}`}
                      value={m.status}
                      disabled={actions.update.isPending}
                      onChange={(e) =>
                        void run(() =>
                          actions.update.mutateAsync({
                            id: m._id,
                            status: e.target.value as Milestone["status"],
                          }),
                        )
                      }
                      className="h-9 rounded-md border border-[#d5e4e3] bg-white px-2 text-[14px]"
                    >
                      {Object.entries(LABEL).map(([v, l]) => (
                        <option key={v} value={v}>
                          {l}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      aria-label={`Remove milestone ${m.title}`}
                      onClick={() => {
                        if (window.confirm(`Remove “${m.title}”?`))
                          void run(
                            () => actions.remove.mutateAsync(m._id),
                            "Milestone removed",
                          );
                      }}
                      className="cursor-pointer text-[13px] text-red-600 underline"
                    >
                      Remove
                    </button>
                  </>
                ) : (
                  <span className="font-onest text-[14px] text-grey-200">
                    {LABEL[m.status]}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {active && (
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            const t = title.trim();
            if (!t) return;
            void run(async () => {
              await actions.add.mutateAsync({
                title: t,
                dueDate: due || undefined,
              });
              setTitle("");
              setDue("");
            }, "Milestone added");
          }}
        >
          <input
            aria-label="New milestone title"
            placeholder="New milestone, e.g. Bank reconciliation complete"
            value={title}
            maxLength={160}
            onChange={(e) => setTitle(e.target.value)}
            className={input}
          />
          <input
            aria-label="Due date"
            type="date"
            value={due}
            onChange={(e) => setDue(e.target.value)}
            className={`${input} sm:w-44`}
          />
          <Button
            type="submit"
            disabled={!title.trim() || actions.add.isPending}
          >
            Add
          </Button>
        </form>
      )}
    </section>
  );
}
