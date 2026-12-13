"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { getErrorMessage } from "@/lib/http";
import { goTo } from "./redirect";
import {
  returnMessage,
  safeSigningUrl,
  useDocusignSignUrl,
  useDocusignSync,
} from "./api";

/** Opens the signing session for the current user. */
export function DocusignSignButton({
  engagementId,
  label = "Review and sign with DocuSign",
  disabled,
  className,
}: {
  engagementId: string;
  label?: string;
  disabled?: boolean;
  /** The app's own primary-button classes. */
  className: string;
}) {
  const signUrl = useDocusignSignUrl(engagementId);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    setError(null);
    try {
      const { url } = await signUrl.mutateAsync();
      const safe = safeSigningUrl(url);
      if (!safe) {
        setError("Signing could not be started. Please try again.");
        return;
      }
      goTo(safe);
    } catch (e) {
      setError(getErrorMessage(e, "Signing could not be started."));
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={disabled || signUrl.isPending}
        onClick={() => void start()}
        className={className}
      >
        {signUrl.isPending ? "Opening DocuSign…" : label}
      </button>
      {error && (
        <p role="alert" className="text-[14px] text-[#b91c1c]">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Shown on the contract page when the signer returns from DocuSign
 * (`?docusign=1&event=…`). Reads the real status back from the API once, then
 * tells the signer what happened.
 */
export function DocusignReturnNotice({
  engagementId,
  onSynced,
}: {
  engagementId: string;
  onSynced: () => void;
}) {
  const params = useSearchParams();
  const pathname = usePathname();
  const returned = params.get("docusign") === "1";
  const message = returnMessage(params.get("event"));
  const sync = useDocusignSync(engagementId, onSynced);
  const ran = useRef(false);
  const mutate = sync.mutate;

  useEffect(() => {
    if (!returned || ran.current) return;
    ran.current = true;
    mutate();
    // Drop the query string so a refresh does not repeat the notice.
    window.history.replaceState(null, "", pathname);
  }, [returned, mutate, pathname]);

  if (!returned || !message) return null;
  const tone =
    sync.isError && message.tone === "success" ? "error" : message.tone;
  const text =
    sync.isError && message.tone === "success"
      ? "We could not confirm your signature yet. Refresh in a moment."
      : message.text;
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={
        tone === "success"
          ? "rounded-[8px] bg-[#e7f6ec] p-3 text-[15px] text-[#14532d]"
          : tone === "error"
            ? "rounded-[8px] bg-[#fdecec] p-3 text-[15px] text-[#7f1d1d]"
            : "rounded-[8px] bg-mist p-3 text-[15px] text-ink"
      }
    >
      {text}
    </p>
  );
}
