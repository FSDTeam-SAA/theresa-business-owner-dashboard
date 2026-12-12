"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { getErrorMessage } from "@/lib/http";
import {
  useDispute,
  useDisputeMessage,
  useMyDisputes,
  useOpenDispute,
  type Dispute,
} from "./api";

export type EngagementOption = { id: string; title: string };

const STATUS = {
  open: "Open",
  under_review: "Under review",
  resolved: "Resolved",
} as const;
const titleOf = (d: Dispute) =>
  (typeof d.engagementId === "object"
    ? d.engagementId?.projectTitle
    : undefined) ?? "Project";
const box = "rounded-[12px] border border-[#e6e7e6] bg-white p-4 sm:p-5";

function NewDispute({ options }: { options: EngagementOption[] }) {
  const open = useOpenDispute();
  const [engagementId, setEngagementId] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    try {
      await open.mutateAsync({ engagementId, reason: reason.trim() });
      toast.success("Dispute opened. Our team has been notified.");
      setReason("");
      setEngagementId("");
    } catch (e) {
      setError(getErrorMessage(e, "Could not open the dispute."));
    }
  };

  return (
    <section
      aria-labelledby="new-dispute"
      className={`${box} flex flex-col gap-3`}
    >
      <h2
        id="new-dispute"
        className="font-onest text-[20px] font-medium text-ink"
      >
        Report a problem
      </h2>
      <p className="font-onest text-[14px] text-grey-200">
        Something wrong with a project? Tell us and an administrator will step
        in. You can open a dispute once a project has started.
      </p>
      {options.length === 0 ? (
        <p className="font-onest text-[14px] text-grey-200">
          You have no started projects yet.
        </p>
      ) : (
        <>
          <label className="font-onest text-[14px] text-ink">
            Project
            <select
              value={engagementId}
              onChange={(e) => setEngagementId(e.target.value)}
              className="mt-1 h-10 w-full rounded-md border border-[#d5e4e3] bg-white px-2 text-[14px]"
            >
              <option value="">Choose a project</option>
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.title}
                </option>
              ))}
            </select>
          </label>
          <label className="font-onest text-[14px] text-ink">
            What happened?
            <textarea
              value={reason}
              maxLength={2000}
              rows={4}
              onChange={(e) => setReason(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#d5e4e3] p-2 text-[14px]"
            />
          </label>
          {error && (
            <p role="alert" className="font-onest text-[14px] text-red-600">
              {error}
            </p>
          )}
          <Button
            className="self-start"
            disabled={!engagementId || !reason.trim() || open.isPending}
            onClick={() => void submit()}
          >
            {open.isPending ? "Sending…" : "Open dispute"}
          </Button>
        </>
      )}
    </section>
  );
}

function Thread({ id }: { id: string }) {
  const { data: d } = useDispute(id);
  const send = useDisputeMessage(id);
  const [text, setText] = useState("");
  if (!d)
    return <p className="font-onest text-[14px] text-grey-200">Loading…</p>;
  return (
    <div className="mt-3 flex flex-col gap-3 border-t border-[#f2f2f2] pt-3">
      <p className="whitespace-pre-wrap font-onest text-[14px] text-ink">
        {d.reason}
      </p>
      <ul aria-label="Messages" className="flex flex-col gap-2">
        {(d.thread ?? []).map((m, i) => (
          <li
            key={m._id ?? i}
            className="rounded-md bg-[#f4f8f7] p-2 font-onest text-[14px]"
          >
            <span className="text-[12px] text-grey-200">
              {m.role === "admin" ? "Support team" : "You"} · {formatDate(m.at)}
            </span>
            <p className="whitespace-pre-wrap">{m.text}</p>
          </li>
        ))}
      </ul>
      {d.status === "resolved" ? (
        <p role="status" className="font-onest text-[14px] text-[#00832c]">
          Resolved
          {d.resolution?.refunded ? " — the platform fee was refunded" : ""}.
          {d.resolution?.note ? ` ${d.resolution.note}` : ""}
        </p>
      ) : (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const t = text.trim();
            if (t)
              send.mutate(t, {
                onSuccess: () => setText(""),
                onError: (err) => toast.error(getErrorMessage(err)),
              });
          }}
        >
          <input
            aria-label="Add a message"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={5000}
            className="h-10 flex-1 rounded-md border border-[#d5e4e3] px-3 text-[14px]"
            placeholder="Add more details…"
          />
          <Button type="submit" disabled={!text.trim() || send.isPending}>
            Send
          </Button>
        </form>
      )}
    </div>
  );
}

/** Raise and follow disputes about projects. Shared by both portals. */
export function DisputesPage({ options }: { options: EngagementOption[] }) {
  const { data, isLoading, error } = useMyDisputes();
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <div className="mx-auto flex w-full max-w-[900px] flex-col gap-6 px-4 py-6 sm:px-6">
      <NewDispute options={options} />
      <section aria-labelledby="my-disputes" className="flex flex-col gap-3">
        <h2
          id="my-disputes"
          className="font-onest text-[20px] font-medium text-ink"
        >
          Your disputes
        </h2>
        {error ? (
          <p role="alert" className="font-onest text-[14px] text-red-600">
            {getErrorMessage(error, "We couldn't load your disputes.")}
          </p>
        ) : isLoading ? (
          <p className="font-onest text-[14px] text-grey-200">Loading…</p>
        ) : !data?.length ? (
          <p className="font-onest text-[14px] text-grey-200">
            You haven’t opened any disputes.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {data.map((d) => (
              <li key={d._id} className={box}>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-onest text-[16px] text-ink">
                      {titleOf(d)}
                    </p>
                    <p className="font-onest text-[12px] text-grey-200">
                      Opened {formatDate(d.createdAt)} · {STATUS[d.status]}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setOpenId(openId === d._id ? null : d._id)}
                  >
                    {openId === d._id ? "Hide" : "View"}
                  </Button>
                </div>
                {openId === d._id && <Thread id={d._id} />}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
