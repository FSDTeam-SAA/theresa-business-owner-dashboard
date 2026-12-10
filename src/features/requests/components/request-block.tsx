import { UserAvatar } from "@/components/shared/user-avatar";
import { cn } from "@/lib/utils";

/** White card with a title and the yellow count pill (Figma "Bdg"). */
export function CountCard({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-label={`${title} (${count})`}
      className="flex w-full flex-col rounded-[12px] bg-white p-5"
    >
      <div className="flex flex-wrap items-end gap-2">
        <h2 className="font-onest text-[24px] leading-[1.2] font-medium text-ink">
          {title}
        </h2>
        <span className="flex h-[29px] items-center justify-center rounded-[300px] bg-[#ffeeb8] px-3 py-1 font-onest text-[18px] leading-[1.2] font-normal text-[#ce673d]">
          <span className="sr-only">Total: </span>
          {count}
        </span>
      </div>
      <ul className="flex flex-col">{children}</ul>
    </section>
  );
}

export type DetailRow = { label: string; value: React.ReactNode };

/**
 * One request/contract entry: avatar + name + subtitle, the Project / Value /
 * Deadline rows with hairline dividers, and an action column on the right.
 */
export function RequestBlock({
  name,
  photo,
  subtitle,
  rows,
  actions,
}: {
  name: string;
  photo?: string;
  subtitle: string;
  rows: DetailRow[];
  actions: React.ReactNode;
}) {
  return (
    <li className="flex flex-col gap-6 border-[#f2f2f2] pt-3 not-first:mt-5 not-first:border-t not-first:pt-5 lg:flex-row lg:items-stretch xl:gap-[120px]">
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="flex items-center gap-2 py-3">
          <UserAvatar name={name} src={photo} size={40} />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="truncate font-onest text-[14px] leading-[1.2] font-medium text-ink-400">
              {name}
            </p>
            <p className="font-onest text-[14px] leading-[1.2] font-light text-grey-200">
              {subtitle}
            </p>
          </div>
        </div>
        <dl className="flex flex-col">
          {rows.map((row, index) => (
            <div
              key={row.label}
              className={cn(
                "flex items-end justify-between gap-4 py-3 font-onest text-[16px] leading-[1.2] font-normal first:pt-0 last:pb-0 sm:text-[18px]",
                index > 0 && "border-t border-[#f2f2f2]",
              )}
            >
              <dt className="shrink-0 text-[#7d7d7d]">{row.label}</dt>
              <dd className="min-w-0 text-right break-words text-ink">{row.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="flex shrink-0 flex-col items-stretch justify-center gap-3 sm:w-[162px] sm:self-end lg:self-auto">
        {actions}
      </div>
    </li>
  );
}
