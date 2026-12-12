"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  downloadDocument,
  useDocuments,
  useUploadDocument,
} from "@/features/documents/api";
import {
  ACCEPTED_EXTENSIONS,
  formatFileSize,
} from "@/features/documents/types";
import { formatDate } from "@/lib/format";
import { getErrorMessage } from "@/lib/http";

const box = "flex flex-col gap-4 rounded-[12px] bg-white p-5";

/** Files shared on this project; both people on the engagement can read them. */
export function DeliverablesPanel({
  engagementId,
  canUpload,
}: {
  engagementId: string;
  canUpload: boolean;
}) {
  const docs = useDocuments({ engagementId, limit: 50 });
  const upload = useUploadDocument();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const onPick = async (file?: File) => {
    if (!file) return;
    setError(null);
    try {
      await upload.mutateAsync({ file, category: "deliverable", engagementId });
    } catch (e) {
      setError(getErrorMessage(e, "Upload failed. Please try again."));
    }
  };

  return (
    <section aria-labelledby="deliverables-title" className={box}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="deliverables-title"
          className="font-onest text-[24px] leading-[1.2] font-medium text-ink"
        >
          Shared files
        </h2>
        {canUpload && (
          <>
            <input
              ref={input}
              type="file"
              hidden
              accept={ACCEPTED_EXTENSIONS}
              aria-label="Upload a file"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                void onPick(f);
              }}
            />
            <Button
              size="sm"
              disabled={upload.isPending}
              onClick={() => input.current?.click()}
            >
              {upload.isPending ? "Uploading…" : "Upload a file"}
            </Button>
          </>
        )}
      </div>
      {error && (
        <p role="alert" className="font-onest text-[14px] text-red-600">
          {error}
        </p>
      )}
      {docs.isLoading ? (
        <p className="font-onest text-[14px] text-grey-200">Loading files…</p>
      ) : docs.isError ? (
        <p role="alert" className="font-onest text-[14px] text-red-600">
          {getErrorMessage(docs.error, "Could not load files.")}
        </p>
      ) : !docs.data?.data.length ? (
        <p className="font-onest text-[14px] font-light text-grey-200">
          No files shared yet. You and your bookkeeper can both add and download
          files here.
        </p>
      ) : (
        <ul className="flex flex-col">
          {docs.data.data.map((d) => (
            <li
              key={d._id}
              className="flex items-center justify-between gap-3 border-b border-[#f2f2f2] py-3 first:pt-0 last:border-b-0 last:pb-0"
            >
              <div className="min-w-0">
                <p className="truncate font-onest text-[16px] text-ink">
                  {d.title}
                </p>
                <p className="font-onest text-[12px] text-grey-200">
                  {d.latest
                    ? `${formatFileSize(d.latest.size)} · ${formatDate(d.latest.uploadedAt)}`
                    : ""}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void downloadDocument(d).catch((e) =>
                    setError(getErrorMessage(e, "Download failed.")),
                  )
                }
              >
                Download
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
