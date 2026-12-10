"use client";

import type { ComponentProps, ReactNode } from "react";
import { MaskIcon } from "@/components/layout/mask-icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { Option } from "../constants";

const CIRCLE = "/images/apply/circle-outline.svg";
const CARET = "/images/apply/caret-down.svg";

/** Figma field: 58px tall, 8px radius, 1px black/30 border, 16px Onest. */
export const fieldClass =
  "w-full rounded-[8px] border border-black/30 bg-white px-4 font-onest text-[16px] leading-[1.2] text-ink outline-none transition-[border-color,box-shadow] placeholder:text-[#999] focus-visible:border-brand-400 focus-visible:ring-2 focus-visible:ring-brand-400/30 aria-invalid:border-alert";

export const fieldId = (name: string) => `apply-${name}`;
const errorId = (name: string) => `apply-${name}-error`;

function Required() {
  return (
    <span aria-hidden="true">
      {" "}
      *
    </span>
  );
}

export function FieldError({ name, message }: { name: string; message?: string }) {
  if (!message) return null;
  return (
    <p
      id={errorId(name)}
      className="font-onest text-[14px] leading-[1.3] text-alert"
    >
      {message}
    </p>
  );
}

function FieldShell({
  name,
  label,
  required,
  error,
  className,
  children,
}: {
  name: string;
  label: string;
  required?: boolean;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <label
        htmlFor={fieldId(name)}
        className="font-onest text-[16px] leading-[1.2] text-ink"
      >
        {label}
        {required ? <Required /> : null}
      </label>
      {children}
      <FieldError name={name} message={error} />
    </div>
  );
}

type TextFieldProps = Omit<ComponentProps<"input">, "name"> & {
  name: string;
  label: string;
  required?: boolean;
  error?: string;
};

export function TextField({
  name,
  label,
  required,
  error,
  className,
  ...props
}: TextFieldProps) {
  return (
    <FieldShell
      name={name}
      label={label}
      required={required}
      error={error}
      className={className}
    >
      <input
        id={fieldId(name)}
        name={name}
        aria-required={required || undefined}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId(name) : undefined}
        className={cn(fieldClass, "h-[58px]")}
        {...props}
      />
    </FieldShell>
  );
}

type TextAreaFieldProps = Omit<ComponentProps<"textarea">, "name"> & {
  name: string;
  label: string;
  error?: string;
};

export function TextAreaField({
  name,
  label,
  error,
  className,
  ...props
}: TextAreaFieldProps) {
  return (
    <FieldShell name={name} label={label} error={error} className={className}>
      <textarea
        id={fieldId(name)}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId(name) : undefined}
        className={cn(fieldClass, "min-h-[157px] resize-y py-4")}
        {...props}
      />
    </FieldShell>
  );
}

export function SelectField({
  name,
  label,
  options,
  value,
  onChange,
  onBlur,
  required = true,
  placeholder = "Please Select",
  error,
  className,
}: {
  name: string;
  label: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  required?: boolean;
  placeholder?: string;
  error?: string;
  className?: string;
}) {
  return (
    <FieldShell
      name={name}
      label={label}
      required={required}
      error={error}
      className={className}
    >
      <Select
        value={value}
        onValueChange={onChange}
        onOpenChange={(open) => {
          if (!open) onBlur?.();
        }}
      >
        <SelectTrigger
          id={fieldId(name)}
          aria-required={required || undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId(name) : undefined}
          className={cn(
            fieldClass,
            "h-[58px]! cursor-pointer gap-[10px] py-0 shadow-none data-[placeholder]:text-[#999] [&>svg]:hidden",
          )}
        >
          <SelectValue placeholder={placeholder} />
          <MaskIcon src={CARET} size={16} className="ml-auto text-ink-400" />
        </SelectTrigger>
        <SelectContent className="max-h-[320px] border-black/10 bg-white font-onest">
          {options.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              className="cursor-pointer py-2.5 text-[15px] text-ink focus:bg-brand-50 focus:text-brand-900"
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FieldShell>
  );
}

type ChoiceGroupBase = {
  name: string;
  legend: string;
  options: Option[];
  required?: boolean;
  error?: string;
  /** Figma lays the services list out in two columns. */
  columns?: 1 | 2;
  className?: string;
  children?: ReactNode;
};

type ChoiceGroupProps = ChoiceGroupBase &
  (
    | { multiple: true; value: string[]; onChange: (value: string[]) => void }
    | { multiple?: false; value: string; onChange: (value: string) => void }
  );

/**
 * Figma draws every option list with the same outline circle. Multi-select
 * lists are real checkboxes and single-choice lists real radios; only the
 * visual is shared.
 */
export function ChoiceGroup(props: ChoiceGroupProps) {
  const {
    name,
    legend,
    options,
    required,
    error,
    columns = 1,
    className,
    children,
  } = props;

  const isChecked = (value: string) =>
    props.multiple ? props.value.includes(value) : props.value === value;

  function toggle(value: string, checked: boolean) {
    if (props.multiple) {
      const next = checked
        ? [...props.value, value]
        : props.value.filter((item) => item !== value);
      // Keep the Figma order regardless of click order.
      props.onChange(
        options.map((option) => option.value).filter((item) => next.includes(item)),
      );
    } else if (checked) {
      props.onChange(value);
    }
  }

  return (
    <fieldset
      id={fieldId(name)}
      aria-required={required || undefined}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? errorId(name) : undefined}
      className={cn("flex min-w-0 flex-col gap-2", className)}
    >
      <legend className="mb-2 font-onest text-[18px] leading-[1.2] font-semibold text-ink sm:text-[20px]">
        {legend}
        {required ? <Required /> : null}
      </legend>
      <div
        className={cn(
          "grid gap-2",
          columns === 2 && "sm:grid-cols-2",
        )}
      >
        {options.map((option) => {
          const checked = isChecked(option.value);
          return (
            <label
              key={option.value}
              className="group flex w-fit cursor-pointer items-center gap-3"
            >
              <input
                type={props.multiple ? "checkbox" : "radio"}
                name={name}
                value={option.value}
                checked={checked}
                onChange={(event) => toggle(option.value, event.target.checked)}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  "relative flex size-6 shrink-0 items-center justify-center rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-brand-400",
                  checked
                    ? "text-brand-900"
                    : "text-[#94a3b8] group-hover:text-brand-400",
                )}
              >
                <MaskIcon src={CIRCLE} size={24} />
                {checked ? (
                  <span className="absolute size-[10px] rounded-full bg-brand-900" />
                ) : null}
              </span>
              <span className="font-onest text-[16px] leading-[1.2] text-ink">
                {option.label}
              </span>
            </label>
          );
        })}
      </div>
      {children}
      <FieldError name={name} message={error} />
    </fieldset>
  );
}
