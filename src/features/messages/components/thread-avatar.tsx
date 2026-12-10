import Image from "next/image";
import { UserAvatar } from "@/components/shared/user-avatar";
import { cn } from "@/lib/utils";
import type { ThreadSummary } from "../utils";

/** Platform Support shows the marketplace mark; people show their API photo. */
export function ThreadAvatar({
  thread,
  size,
  className,
}: {
  thread: Pick<ThreadSummary, "kind" | "name" | "avatar">;
  size: number;
  className?: string;
}) {
  if (thread.kind === "support") {
    return (
      <span
        className={cn(
          "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-50 ring-1 ring-brand-100",
          className,
        )}
        style={{ width: size, height: size }}
      >
        <Image
          src="/images/dashboard/logo.png"
          alt="Bookkeepers Marketplace"
          width={Math.round(size * 0.7)}
          height={Math.round(size * 0.7)}
          className="object-contain"
        />
      </span>
    );
  }
  return (
    <UserAvatar
      name={thread.name}
      src={thread.avatar}
      size={size}
      className={className}
    />
  );
}
