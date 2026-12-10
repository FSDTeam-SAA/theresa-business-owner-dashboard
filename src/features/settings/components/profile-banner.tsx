"use client";

import Image from "next/image";
import { Camera } from "lucide-react";
import { useEffect, useId, useMemo } from "react";
import { UserAvatar } from "@/components/shared/user-avatar";
import { cn } from "@/lib/utils";
import { LOGO_TYPES } from "../utils";

const ringClass =
  "size-[120px] rounded-full border-8 border-white bg-white sm:size-[160px]";

/** Object URL for a picked file, revoked when it changes or unmounts. */
export function useFilePreview(file: File | null) {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  return url;
}

function LogoImage({
  name,
  src,
  previewUrl,
}: {
  name: string;
  src?: string | null;
  previewUrl?: string | null;
}) {
  if (previewUrl)
    return (
      <span className={cn("relative block overflow-hidden", ringClass)}>
        <Image
          src={previewUrl}
          alt={`New logo preview for ${name}`}
          fill
          unoptimized
          sizes="160px"
          className="object-cover"
        />
      </span>
    );
  return (
    <UserAvatar
      name={name}
      src={src}
      size={160}
      className={cn(ringClass, "bg-brand-900 size-[120px]! sm:size-[160px]!")}
    />
  );
}

/**
 * Figma cover banner (deep teal at 80%) with the round logo overlapping its
 * lower edge. When `onPick` is given the logo becomes a file picker.
 */
export function ProfileBanner({
  name,
  src,
  previewUrl,
  onPick,
  pickError,
  disabled,
}: {
  name: string;
  src?: string | null;
  previewUrl?: string | null;
  onPick?: (file: File) => void;
  pickError?: string | null;
  disabled?: boolean;
}) {
  const inputId = useId();

  return (
    <div className="flex w-full flex-col items-center">
      <div
        aria-hidden="true"
        className="mb-[-60px] h-[160px] w-full rounded-[8px] bg-brand-900/80 sm:mb-[-86px] sm:h-[260px]"
      />
      {onPick ? (
        <div className="relative z-10 flex flex-col items-center gap-2">
          <input
            id={inputId}
            type="file"
            accept={LOGO_TYPES.join(",")}
            className="peer sr-only"
            disabled={disabled}
            aria-describedby={`${inputId}-help`}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) onPick(file);
            }}
          />
          <label
            htmlFor={inputId}
            className={cn(
              "group relative cursor-pointer rounded-full peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-400",
              disabled && "cursor-not-allowed opacity-70",
            )}
          >
            <LogoImage name={name} src={src} previewUrl={previewUrl} />
            <span className="absolute inset-2 flex items-center justify-center rounded-full bg-brand-900/0 text-white transition-colors group-hover:bg-brand-900/45">
              <span className="flex size-10 items-center justify-center rounded-full bg-brand-900/80 ring-2 ring-white">
                <Camera className="size-5" aria-hidden="true" />
              </span>
            </span>
            <span className="sr-only">Change logo</span>
          </label>
          <p
            id={`${inputId}-help`}
            className="font-onest text-[12px] leading-[1.3] font-light text-grey-200"
          >
            JPG, PNG or WebP, up to 5 MB
          </p>
          {pickError ? (
            <p role="alert" className="font-onest text-[14px] text-alert">
              {pickError}
            </p>
          ) : null}
        </div>
      ) : (
        <div className="relative z-10">
          <LogoImage name={name} src={src} previewUrl={previewUrl} />
        </div>
      )}
    </div>
  );
}
