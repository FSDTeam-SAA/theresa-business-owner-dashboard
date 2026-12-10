"use client";

import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getErrorMessage, getErrorStatus } from "@/lib/http";
import { cn } from "@/lib/utils";
import type { Id } from "@/types/domain";
import { useRequestInterview } from "../api";
import {
  buildRequestPayload,
  createRequestSchema,
  emptyRequestForm,
  todayDateString,
  type RequestFormValues,
} from "../utils";
import { filledButtonClass, outlineButtonClass } from "./match-ui";

export type RequestTarget = { id: Id; name: string };

const fieldClass =
  "h-12 rounded-[8px] border-brand-900/20 bg-white px-4 font-onest text-[16px] text-ink shadow-none placeholder:text-grey-200 focus-visible:border-brand-400 focus-visible:ring-brand-400/30 md:text-[16px]";

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className="font-onest text-[16px] leading-[1.2] text-ink"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="font-onest text-[14px] text-alert">
          {error}
        </p>
      ) : hint ? (
        <p
          id={`${id}-hint`}
          className="font-onest text-[13px] font-light text-muted-text"
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function RequestForm({
  target,
  onDone,
  onRequested,
}: {
  target: RequestTarget;
  onDone: () => void;
  onRequested?: (id: Id) => void;
}) {
  const today = todayDateString();
  const schema = useMemo(() => createRequestSchema(today), [today]);
  const mutation = useRequestInterview();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RequestFormValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyRequestForm,
  });

  const submit = handleSubmit(async (values) => {
    try {
      await mutation.mutateAsync({
        bookkeeperId: target.id,
        body: buildRequestPayload(values),
      });
      toast.success(`Interview request sent to ${target.name}`);
      onRequested?.(target.id);
      onDone();
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Could not send the interview request."),
      );
      if (getErrorStatus(error) === 409) {
        onRequested?.(target.id);
        onDone();
      }
    }
  });

  const describedBy = (id: keyof RequestFormValues, hint = false) =>
    errors[id] ? `req-${id}-error` : hint ? `req-${id}-hint` : undefined;

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <Field
        id="req-projectTitle"
        label="Project title"
        hint="Recommended: helps the bookkeeper understand your request."
        error={errors.projectTitle?.message}
      >
        <Input
          id="req-projectTitle"
          placeholder="e.g. E-commerce bookkeeping setup"
          maxLength={200}
          autoFocus
          aria-invalid={Boolean(errors.projectTitle)}
          aria-describedby={describedBy("projectTitle", true)}
          className={fieldClass}
          {...register("projectTitle")}
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id="req-projectValue"
          label="Project value ($)"
          error={errors.projectValue?.message}
        >
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 font-onest text-[16px] text-muted-text"
            >
              $
            </span>
            <Input
              id="req-projectValue"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              placeholder="2400"
              aria-invalid={Boolean(errors.projectValue)}
              aria-describedby={describedBy("projectValue")}
              className={cn(fieldClass, "pl-8")}
              {...register("projectValue")}
            />
          </div>
        </Field>
        <Field
          id="req-deadline"
          label="Deadline"
          error={errors.deadline?.message}
        >
          <Input
            id="req-deadline"
            type="date"
            min={today}
            aria-invalid={Boolean(errors.deadline)}
            aria-describedby={describedBy("deadline")}
            className={fieldClass}
            {...register("deadline")}
          />
        </Field>
      </div>
      <Field id="req-note" label="Note" error={errors.note?.message}>
        <Textarea
          id="req-note"
          rows={4}
          maxLength={2000}
          placeholder="Share your current setup, timeline or anything the bookkeeper should know."
          aria-invalid={Boolean(errors.note)}
          aria-describedby={describedBy("note")}
          className={cn(fieldClass, "h-auto min-h-[112px] py-3")}
          {...register("note")}
        />
      </Field>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onDone}
          disabled={mutation.isPending}
          className={outlineButtonClass}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={mutation.isPending}
          className={filledButtonClass}
        >
          {mutation.isPending ? "Sending…" : "Send Request"}
        </button>
      </div>
    </form>
  );
}

/** "Request For Interview" dialog (POST /request/:bookkeeperId). */
export function RequestInterviewDialog({
  target,
  onClose,
  onRequested,
}: {
  target: RequestTarget | null;
  onClose: () => void;
  onRequested?: (id: Id) => void;
}) {
  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-6 overflow-y-auto rounded-[12px] border-0 bg-white p-6 font-onest sm:max-w-[600px] sm:p-8">
        <DialogHeader className="gap-2 text-left">
          <DialogTitle className="font-onest text-[24px] leading-[1.2] font-medium text-ink">
            Request For Interview
          </DialogTitle>
          <DialogDescription className="font-onest text-[16px] leading-[1.5] font-light text-muted-text">
            {target
              ? `Tell ${target.name} about your project. Every field is optional, but a project title helps them respond.`
              : null}
          </DialogDescription>
        </DialogHeader>
        {target ? (
          <RequestForm
            key={target.id}
            target={target}
            onDone={onClose}
            onRequested={onRequested}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
