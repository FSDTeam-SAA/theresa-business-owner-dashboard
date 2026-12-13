"use client";

import { Download, Paperclip } from "lucide-react";
import { toast } from "sonner";
import { downloadDocument } from "@/features/documents/api";
import { formatFileSize } from "@/features/documents/types";
import { getErrorMessage } from "@/lib/http";
import { cn } from "@/lib/utils";
import type { MessageAttachment } from "@/types/domain";

/** Files shared in a message; each downloads through the authenticated vault API. */
export function AttachmentChips({
  attachments,
  mine,
}: {
  attachments?: MessageAttachment[];
  mine: boolean;
}) {
  if (!attachments?.length) return null;

  async function download(file: MessageAttachment) {
    try {
      await downloadDocument({
        _id: file._id,
        title: file.title,
        latest: { originalName: file.originalName },
      });
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not download the file."));
    }
  }

  return (
    <ul
      aria-label="Attachments"
      className={cn("flex max-w-full flex-col gap-1.5", mine && "items-end")}
    >
      {attachments.map((file) => {
        const name = file.originalName || file.title;
        return (
          <li key={file._id} className="max-w-full">
            <button
              type="button"
              onClick={() => void download(file)}
              aria-label={`Download ${name}`}
              className="flex max-w-full cursor-pointer items-center gap-2 rounded-[10px] border border-[#d5e4e3] bg-white px-3 py-2 text-left font-onest text-[14px] leading-[1.2] text-brand-900 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-400"
            >
              <Paperclip className="size-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 truncate">{name}</span>
              {file.size ? (
                <span className="shrink-0 font-light text-muted-text">
                  {formatFileSize(file.size)}
                </span>
              ) : null}
              <Download className="size-4 shrink-0" aria-hidden="true" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
