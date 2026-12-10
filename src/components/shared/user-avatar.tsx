import Image from "next/image";
import { cn } from "@/lib/utils";
import { initials } from "@/lib/format";

/**
 * Round profile photo. Falls back to the Figma placeholder (a deep-teal
 * circle) with the person's initials when the API has no picture.
 */
export function UserAvatar({
  name,
  src,
  size = 40,
  className,
}: {
  name: string;
  src?: string | null;
  size?: number;
  className?: string;
}) {
  const style = { width: size, height: size };
  if (src && /^https:\/\//.test(src)) {
    return (
      <span
        className={cn("relative shrink-0 overflow-hidden rounded-full", className)}
        style={style}
      >
        <Image
          src={src}
          alt={`${name}'s photo`}
          fill
          unoptimized
          sizes={`${size}px`}
          className="object-cover"
        />
      </span>
    );
  }
  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-brand-900 font-onest font-medium text-brand-50",
        className,
      )}
      style={{ ...style, fontSize: Math.max(10, Math.round(size * 0.36)) }}
    >
      {initials(name)}
    </span>
  );
}
