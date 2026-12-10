import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const fieldLabel =
  "font-onest text-[16px] leading-[1.2] font-normal text-[#6a6a6a]";

/** Figma inputs: 8px radius, 16px padding, #c3c3c3 hairline ("Detail" style). */
export const inputClass =
  "w-full min-w-0 rounded-[8px] border border-[#c3c3c3] bg-white p-4 font-onest text-[16px] leading-[1.2] font-light text-ink-400 outline-none placeholder:text-[#999] focus-visible:border-brand-400 focus-visible:ring-2 focus-visible:ring-brand-400/20 aria-invalid:border-alert disabled:opacity-60";

/** Figma "Business Name / Field / description" inputs: darker #6a6a6a border, 54px tall. */
export const strongInputClass =
  "w-full min-w-0 rounded-[8px] border border-[#6a6a6a] bg-white px-4 py-2 font-onest text-[16px] leading-[1.2] font-normal text-[#4d4d4d] outline-none placeholder:text-[#999] focus-visible:border-brand-400 focus-visible:ring-2 focus-visible:ring-brand-400/20 aria-invalid:border-alert disabled:opacity-60";

export const primaryButton =
  "inline-flex h-[46px] w-full cursor-pointer items-center justify-center rounded-[8px] bg-brand-900 px-8 font-onest text-[16px] leading-[1.2] font-normal text-white hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 disabled:cursor-wait disabled:opacity-60 sm:w-[211px]";

export const outlineButton =
  "inline-flex h-[48px] w-full cursor-pointer items-center justify-center rounded-[8px] border border-[#64748b] bg-transparent px-4 py-2 font-onest text-[16px] leading-[1.2] font-medium text-[#6a6a6a] hover:bg-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 disabled:opacity-60 sm:w-[234px]";

export function Field({
  id,
  label,
  error,
  hint,
  children,
  gap = "gap-3",
  className,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
  gap?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col", gap, className)}>
      <label htmlFor={id} className={fieldLabel}>
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="font-onest text-[14px] leading-[1.3] text-alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="font-onest text-[14px] leading-[1.3] font-light text-grey-200">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Wires `aria-invalid` / `aria-describedby` to the matching <Field> message. */
export function describe(id: string, error?: string, hasHint = false) {
  return {
    id,
    "aria-invalid": error ? (true as const) : undefined,
    "aria-describedby": error ? `${id}-error` : hasHint ? `${id}-hint` : undefined,
  };
}
