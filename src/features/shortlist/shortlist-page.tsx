"use client";

import Link from "next/link";
import { useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { toast } from "sonner";
import { getData, getErrorMessage } from "@/lib/http";
import { queryKeys } from "@/lib/query-keys";
import type { Bookkeeper } from "@/types/domain";
import { useShortlist, useToggleShortlist } from "./api";

const MAX_COMPARE = 3;
const name = (b: Bookkeeper) =>
  [b.firstName, b.lastName].filter(Boolean).join(" ") || "Bookkeeper";
const place = (b: Bookkeeper) =>
  [b.city, b.state].filter(Boolean).join(", ") || "—";

type Row = { label: string; value: (b: Bookkeeper) => React.ReactNode };
const ROWS: Row[] = [
  { label: "Title", value: (b) => b.professionalTitle || "—" },
  {
    label: "Hourly rate",
    value: (b) => (b.hourlyRate ? `$${b.hourlyRate}/hr` : "—"),
  },
  {
    label: "Experience",
    value: (b) =>
      b.yearsOfExperience != null ? `${b.yearsOfExperience} years` : "—",
  },
  { label: "Availability", value: (b) => b.availability || "—" },
  { label: "Work arrangement", value: (b) => b.workArrangement || "—" },
  { label: "Location", value: place },
  { label: "Software", value: (b) => b.bookkeepingselect?.join(", ") || "—" },
  { label: "Skills", value: (b) => b.skills?.slice(0, 8).join(", ") || "—" },
  {
    label: "Certifications",
    value: (b) =>
      b.certifications?.length ? `${b.certifications.length}` : "—",
  },
  { label: "Languages", value: (b) => b.languages?.join(", ") || "—" },
];

function CompareTable({ people }: { people: Bookkeeper[] }) {
  return (
    <div className="overflow-x-auto rounded-[12px] border border-[#e6e7e6] bg-white">
      <table className="w-full min-w-[560px] border-collapse text-left font-onest text-[14px]">
        <caption className="sr-only">Side-by-side comparison</caption>
        <thead>
          <tr className="bg-brand-50">
            <th scope="col" className="p-3 font-medium text-ink">
              &nbsp;
            </th>
            {people.map((p) => (
              <th
                key={p._id}
                scope="col"
                className="p-3 font-semibold text-ink"
              >
                <Link
                  href={`/dashboard/matches/${p._id}`}
                  className="underline-offset-2 hover:underline"
                >
                  {name(p)}
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.label} className="border-t border-[#f2f2f2]">
              <th scope="row" className="p-3 font-normal text-grey-200">
                {r.label}
              </th>
              {people.map((p) => (
                <td key={p._id} className="p-3 text-ink">
                  {r.value(p)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Saved bookkeepers, with a side-by-side comparison of up to three. */
export function ShortlistPage() {
  const list = useShortlist();
  const toggle = useToggleShortlist();
  const [picked, setPicked] = useState<string[]>([]);
  const ids = (list.data ?? []).map((s) => s.bookkeeperId);
  const profiles = useQueries({
    queries: ids.map((id) => ({
      queryKey: queryKeys.bookkeeper(id),
      queryFn: () =>
        getData<Bookkeeper>(`/bookkeeper/${encodeURIComponent(id)}`),
      staleTime: 60_000,
    })),
  });
  const loaded = profiles
    .map((q) => q.data)
    .filter((b): b is Bookkeeper => !!b);
  const chosen = loaded.filter((b) => picked.includes(b._id));

  const togglePick = (id: string) => {
    if (picked.includes(id)) return setPicked(picked.filter((x) => x !== id));
    if (picked.length >= MAX_COMPARE)
      return void toast.info(
        `You can compare up to ${MAX_COMPARE} bookkeepers at a time.`,
      );
    setPicked([...picked, id]);
  };

  if (list.isLoading)
    return (
      <p className="px-6 py-6 font-onest text-grey-200">
        Loading your shortlist…
      </p>
    );
  if (list.isError)
    return (
      <p role="alert" className="px-6 py-6 font-onest text-red-600">
        {getErrorMessage(list.error, "We couldn't load your shortlist.")}
      </p>
    );
  if (!ids.length)
    return (
      <div className="px-4 py-6 sm:px-6">
        <p className="rounded-[12px] bg-white p-6 font-onest text-[16px] text-grey-200">
          Your shortlist is empty. Use “Save” on a matched bookkeeper to keep
          them here and compare them.
        </p>
        <Link
          href="/dashboard/matches/bookkeepers"
          className="mt-4 inline-block font-onest text-[14px] underline"
        >
          See your matches
        </Link>
      </div>
    );

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 py-6 sm:px-6">
      <ul aria-label="Saved bookkeepers" className="flex flex-col gap-3">
        {ids.map((id, i) => {
          const b = profiles[i]?.data;
          return (
            <li
              key={id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#e6e7e6] bg-white p-4"
            >
              <div className="min-w-0">
                <p className="font-onest text-[18px] text-ink">
                  {b
                    ? name(b)
                    : profiles[i]?.isError
                      ? "Unavailable profile"
                      : "Loading…"}
                </p>
                {b && (
                  <p className="font-onest text-[13px] text-grey-200">
                    {b.professionalTitle ?? ""}
                    {b.hourlyRate ? ` · $${b.hourlyRate}/hr` : ""}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-3">
                {b && (
                  <label className="flex items-center gap-2 font-onest text-[14px]">
                    <input
                      type="checkbox"
                      checked={picked.includes(id)}
                      onChange={() => togglePick(id)}
                      aria-label={`Compare ${name(b)}`}
                    />
                    Compare
                  </label>
                )}
                {b && (
                  <Link
                    href={`/dashboard/matches/${id}`}
                    className="font-onest text-[14px] underline"
                  >
                    View profile
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() =>
                    toggle.mutate(
                      { id, saved: true },
                      { onError: (e) => toast.error(getErrorMessage(e)) },
                    )
                  }
                  className="cursor-pointer font-onest text-[14px] text-red-600 underline"
                >
                  Remove
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {chosen.length >= 2 ? (
        <CompareTable people={chosen} />
      ) : (
        <p className="font-onest text-[14px] text-grey-200">
          Tick two or three bookkeepers to compare them side by side.
        </p>
      )}
    </div>
  );
}
