"use client";

import Image from "next/image";
import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { MESSAGE_MAX_LENGTH } from "../utils";

/**
 * Figma composer: rounded "Type a message…" field and a round send button.
 * Enter sends, Shift+Enter inserts a newline. The Figma paperclip is omitted
 * because the API has no attachment upload endpoint.
 */
export function MessageComposer({
  onSend,
  disabled,
  sending,
}: {
  /** Resolves `false` when the send failed, so the draft can be restored. */
  onSend: (text: string) => Promise<boolean>;
  disabled?: boolean;
  sending: boolean;
}) {
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const inputId = useId();
  const text = draft.trim();
  const canSend = Boolean(text) && !sending && !disabled;

  async function submit() {
    if (!canSend) return;
    setDraft("");
    const ok = await onSend(text);
    if (!ok) setDraft((current) => current || text);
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
      className="flex shrink-0 items-end gap-2.5 border-t border-[#d5e4e3] bg-white px-4 pt-[17px] pb-4 sm:px-6"
    >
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
