"use client";

import Image from "next/image";
import { Paperclip, X } from "lucide-react";
import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ACCEPTED_EXTENSIONS, formatFileSize } from "@/features/documents/types";
import { MAX_ATTACHMENTS, MESSAGE_MAX_LENGTH } from "../utils";

const ALLOWED_EXTENSIONS = ACCEPTED_EXTENSIONS.split(",");

function hasAllowedExtension(name: string) {
  const dot = name.lastIndexOf(".");
  return dot >= 0 && ALLOWED_EXTENSIONS.includes(name.slice(dot).toLowerCase());
}

/**
 * Figma composer: rounded "Type a message…" field, a paperclip and a round
 * send button. Enter sends, Shift+Enter inserts a newline. Up to
 * `MAX_ATTACHMENTS` files (vault types) can be attached; text is optional then.
 */
export function MessageComposer({
  onSend,
  disabled,
  sending,
  allowAttachments = false,
}: {
  /** Resolves `false` when the send failed, so the draft and files can be restored. */
  onSend: (text: string, files: File[]) => Promise<boolean>;
  disabled?: boolean;
  sending: boolean;
  allowAttachments?: boolean;
}) {
  const [draft, setDraft] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const text = draft.trim();
  const canSend = (Boolean(text) || files.length > 0) && !sending && !disabled;

  function addFiles(picked: File[]) {
    const allowed = picked.filter((file) => hasAllowedExtension(file.name));
    let error =
      allowed.length < picked.length
        ? "Allowed files: PDF, PNG, JPG, CSV, TXT, DOC(X) and XLS(X)."
        : "";
    const room = MAX_ATTACHMENTS - files.length;
    if (allowed.length > room) {
      error = `You can attach up to ${MAX_ATTACHMENTS} files per message.`;
    }
    setFileError(error);
    if (room > 0 && allowed.length) setFiles([...files, ...allowed.slice(0, room)]);
  }

  async function submit() {
    if (!canSend) return;
    setDraft("");
    setFileError("");
    const ok = await onSend(text, files);
    if (ok) setFiles([]);
    else setDraft((current) => current || text);
    inputRef.current?.focus();
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void submit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void submit();
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex shrink-0 flex-wrap items-end gap-2.5 border-t border-[#d5e4e3] bg-white px-4 pt-[17px] pb-4 sm:px-6"
    >
      {files.length > 0 ? (
        <ul
          aria-label="Attached files"
          className="flex w-full flex-wrap gap-2"
        >
          {files.map((file, index) => (
            <li
              key={`${file.name}-${index}`}
              className="flex max-w-full items-center gap-1.5 rounded-full border border-[#d5e4e3] bg-brand-50 py-1 pr-1 pl-3 font-onest text-[13px] text-brand-900"
            >
              <span className="truncate">
                {file.name} · {formatFileSize(file.size)}
              </span>
              <button
                type="button"
                disabled={sending}
                onClick={() =>
                  setFiles(files.filter((_, position) => position !== index))
                }
                aria-label={`Remove ${file.name}`}
                className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-brand-900/10 focus-visible:outline-2 focus-visible:outline-brand-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {fileError ? (
        <p role="alert" className="w-full font-onest text-[13px] text-alert">
          {fileError}
        </p>
      ) : null}
      {allowAttachments ? (
        <>
          <input
            ref={fileRef}
            type="file"
            multiple
            hidden
            accept={ACCEPTED_EXTENSIONS}
            data-testid="attachment-input"
            onChange={(event) => {
              const picked = Array.from(event.target.files ?? []);
              event.target.value = "";
              addFiles(picked);
            }}
          />
          <button
            type="button"
            disabled={disabled || sending || files.length >= MAX_ATTACHMENTS}
            onClick={() => fileRef.current?.click()}
            aria-label="Attach files"
            className="mb-[7px] flex size-[38px] shrink-0 cursor-pointer items-center justify-center rounded-[19px] text-brand-900 hover:bg-brand-900/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Paperclip className="size-5" aria-hidden="true" />
          </button>
        </>
      ) : null}
      <label htmlFor={inputId} className="sr-only">
        Message
      </label>
      <textarea
        id={inputId}
        ref={inputRef}
        rows={1}
        value={draft}
        disabled={disabled}
        maxLength={MESSAGE_MAX_LENGTH}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Type a message..."
        aria-describedby={`${inputId}-hint`}
        className="field-sizing-content max-h-[160px] min-h-[52px] min-w-0 flex-1 resize-none rounded-[32px] border border-[#c3c3c3] bg-transparent px-4 py-[15px] font-onest text-[16px] leading-[1.2] font-light text-ink outline-none placeholder:text-ink-400 focus-visible:border-brand-400 disabled:cursor-not-allowed disabled:opacity-60"
      />
      <span id={`${inputId}-hint`} className="sr-only">
        Press Enter to send, Shift and Enter for a new line.
      </span>
      <button
        type="submit"
        disabled={!canSend}
        aria-label={sending ? "Sending message" : "Send message"}
        className="mb-[7px] flex size-[38px] shrink-0 cursor-pointer items-center justify-center rounded-[19px] bg-brand-900 transition-colors hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Image
          src="/images/dashboard/messages/send.svg"
          alt=""
          width={20}
          height={20}
          unoptimized
        />
      </button>
    </form>
  );
}
