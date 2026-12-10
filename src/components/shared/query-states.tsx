import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** White Figma card used by every dashboard section. */
export const cardClass =
  "rounded-[8px] bg-white drop-shadow-[0px_4px_3px_rgba(0,0,0,0.06)]";

export function LoadingRows({
  rows = 3,
  className,
  rowClassName = "h-[120px]",
}: {
  rows?: number;
  className?: string;
  rowClassName?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn("flex w-full flex-col gap-6", className)}
    >
      <span className="sr-only">Loading…</span>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton
          key={index}
          className={cn("w-full rounded-[8px] bg-brand-50", rowClassName)}
        />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        cardClass,
        "flex w-full flex-col items-center gap-3 px-6 py-12 text-center",
        className,
      )}
    >
      <p className="font-onest text-[18px] leading-[1.2] font-semibold text-ink">
        {title}
      </p>
      {description ? (
        <p className="max-w-[520px] font-onest text-[14px] leading-[1.5] font-light text-grey-200">
          {description}
        </p>
      ) : null}
      {action}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
  className,
}: {
  message: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        cardClass,
        "flex w-full flex-col items-center gap-3 px-6 py-10 text-center",
        className,
      )}
    >
      <p className="font-onest text-[16px] leading-[1.4] text-alert">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="h-10 cursor-pointer rounded-[8px] border border-brand-800 px-6 font-onest text-[14px] font-medium text-brand-800 hover:bg-brand-50"
        >
          Try again
        </button>
      ) : null}
    </div>
  );
}
