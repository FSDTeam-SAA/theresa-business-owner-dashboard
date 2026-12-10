"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useId } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCurrentUser } from "@/features/account/api";
import { formatCents, fullName } from "@/lib/format";
import { getErrorMessage } from "@/lib/http";
import type { Engagement } from "@/types/domain";
import { useSignEngagement } from "../api";
import { dialogClass, outlineButton, primaryButton } from "./styles";

const signSchema = z.object({
  signature: z
    .string()
    .trim()
    .min(2, "Type your full legal name to sign.")
    .max(200, "Use at most 200 characters."),
  accepted: z
    .boolean()
    .refine((value) => value, "Accept the contract terms to continue."),
});

type SignValues = z.infer<typeof signSchema>;

/**
 * Typed-signature contract acceptance (`POST /engagement/:id/sign`). The
 * backend stores the typed name; there is no file upload or e-sign provider.
 */
export function SignContractDialog({
  engagement,
  open,
  onOpenChange,
}: {
  engagement: Engagement;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const sign = useSignEngagement();
  const router = useRouter();
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !sign.isPending && onOpenChange(next)}
    >
      <DialogContent className={dialogClass}>
        <DialogHeader>
          <DialogTitle className="font-onest text-[24px] leading-[1.2] font-medium text-ink">
            Sign contract
          </DialogTitle>
          <DialogDescription className="font-onest text-[14px] leading-[1.5] font-light text-muted-text">
            Review the terms below. Signing moves the contract to payment; it
            becomes active once the platform fee is paid.
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <SignForm
            engagement={engagement}
            pending={sign.isPending}
            onCancel={() => onOpenChange(false)}
            onSubmit={(values) =>
              sign.mutate(
                { id: engagement._id, signature: values.signature.trim() },
                {
                  onSuccess: () => {
                    onOpenChange(false);
                    toast.success(
                      "Contract signed. Pay the platform fee to activate it.",
                      {
                        action: {
                          label: "Go to Payments",
                          onClick: () =>
                            router.push(
                              `/dashboard/payments?engagement=${engagement._id}`,
                            ),
                        },
                      },
                    );
                  },
                  onError: (error) => toast.error(getErrorMessage(error)),
                },
              )
            }
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function SignForm({
  engagement,
  pending,
  onCancel,
  onSubmit,
}: {
  engagement: Engagement;
  pending: boolean;
  onCancel: () => void;
  onSubmit: (values: SignValues) => void;
}) {
  const { data: user } = useCurrentUser();
  const nameId = useId();
  const acceptId = useId();
  const termsId = useId();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SignValues>({
    resolver: zodResolver(signSchema),
    defaultValues: { signature: user ? fullName(user, "") : "", accepted: false },
  });

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-5"
    >
      <dl className="flex flex-col gap-3 rounded-[8px] bg-mist p-4 font-onest text-[16px] leading-[1.2]">
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="text-[#7d7d7d]">Contract</dt>
          <dd className="text-right text-ink">
            {engagement.projectTitle || "Untitled contract"}
          </dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="text-[#7d7d7d]">Value</dt>
          <dd className="text-ink">
            {formatCents(engagement.projectValueCents, engagement.currency)}
          </dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="text-[#7d7d7d]">Platform fee (10%)</dt>
          <dd className="text-ink">
            {formatCents(engagement.platformFeeCents, engagement.currency)}
          </dd>
        </div>
      </dl>

      <section aria-labelledby={termsId} className="flex flex-col gap-2">
        <h3
          id={termsId}
          className="font-onest text-[16px] leading-[1.2] font-medium text-ink"
        >
          Contract terms
        </h3>
        <div
          tabIndex={0}
          className="max-h-[220px] overflow-y-auto rounded-[8px] border border-[#e6e7e6] p-4 font-onest text-[14px] leading-[1.5] font-light whitespace-pre-wrap text-ink-400 focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:outline-none"
        >
          {engagement.contractText?.trim() ||
            engagement.projectDetails ||
            "No contract text was provided."}
        </div>
      </section>

      <div className="flex flex-col gap-2">
        <label
          htmlFor={nameId}
          className="font-onest text-[14px] leading-[1.2] font-medium text-ink"
        >
          Type your full legal name
        </label>
        <input
          id={nameId}
          autoComplete="name"
          maxLength={200}
          aria-invalid={Boolean(errors.signature)}
          aria-describedby={errors.signature ? `${nameId}-error` : undefined}
          className="h-12 rounded-[8px] border border-field-border px-4 font-onest text-[16px] text-ink outline-none focus-visible:border-brand-400 focus-visible:ring-2 focus-visible:ring-brand-400/30 aria-invalid:border-alert"
          {...register("signature")}
        />
        {errors.signature ? (
          <p id={`${nameId}-error`} className="text-[13px] text-alert">
            {errors.signature.message}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex items-start gap-3">
          <Controller
            control={control}
            name="accepted"
            render={({ field }) => (
              <Checkbox
                id={acceptId}
                checked={field.value}
                onCheckedChange={(value) => field.onChange(value === true)}
                onBlur={field.onBlur}
                aria-invalid={Boolean(errors.accepted)}
                aria-describedby={
                  errors.accepted ? `${acceptId}-error` : undefined
                }
                className="mt-0.5 size-5 border-brand-400 data-[state=checked]:border-brand-900 data-[state=checked]:bg-brand-900 data-[state=checked]:text-mist"
              />
            )}
          />
          <label
            htmlFor={acceptId}
            className="cursor-pointer font-onest text-[14px] leading-[1.4] font-light text-ink"
          >
            I have read and accept the contract terms
          </label>
        </div>
        {errors.accepted ? (
          <p id={`${acceptId}-error`} className="text-[13px] text-alert">
            {errors.accepted.message}
          </p>
        ) : null}
      </div>

      <DialogFooter className="gap-2">
        <button
          type="button"
          className={outlineButton}
          onClick={onCancel}
          disabled={pending}
        >
          Cancel
        </button>
        <button
          type="submit"
          className={primaryButton}
          disabled={pending}
          aria-busy={pending}
        >
          {pending ? "Signing…" : "Sign Contract"}
        </button>
      </DialogFooter>
    </form>
  );
}
