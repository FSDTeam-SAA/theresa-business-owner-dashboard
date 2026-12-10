/** Figma button recipes shared by requests, contracts and payments. */
export const primaryButton =
  "inline-flex items-center justify-center gap-1 rounded-[8px] bg-brand-900 px-6 py-3 font-onest text-[14px] leading-[1.2] font-light text-mist transition-colors hover:bg-brand-800 focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 enabled:cursor-pointer";

export const outlineButton =
  "inline-flex items-center justify-center gap-1 rounded-[8px] border border-brand-800 px-6 py-3 font-onest text-[14px] leading-[1.2] font-light text-brand-800 transition-colors hover:bg-brand-50 focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent enabled:cursor-pointer";

export const dangerOutlineButton =
  "inline-flex items-center justify-center gap-1 rounded-[8px] border border-[#dc2626] px-6 py-3 font-onest text-[14px] leading-[1.2] font-light text-[#dc2626] transition-colors hover:bg-[#dc26260d] focus-visible:ring-2 focus-visible:ring-[#dc2626]/40 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 enabled:cursor-pointer";

/** Figma "Bdg" pill: fully rounded, 12px light text. */
export const roundPill =
  "inline-flex shrink-0 items-center justify-center rounded-[99px] px-3 py-1 font-onest text-[12px] leading-[1.2] font-light whitespace-nowrap";

/** Figma table status pill: 4px radius, 14px medium text, 120px min width. */
export const rectPill =
  "inline-flex min-w-[120px] items-center justify-center rounded-[4px] p-2 font-onest text-[14px] leading-[1.2] font-medium whitespace-nowrap";

/** White 12px-radius card used across these screens. */
export const panelCard = "rounded-[12px] bg-white";

export const dialogClass =
  "max-h-[90vh] overflow-y-auto rounded-[12px] border-0 bg-white p-6 font-onest sm:max-w-[560px]";

/** Content column below the header: 24px gutters, 1486px max content. */
export const pageBody =
  "mx-auto flex w-full max-w-[1534px] flex-col gap-6 px-4 py-6 sm:px-6";

/** Filled link-button used in empty states. */
export const ctaLink =
  "inline-flex h-[48px] items-center justify-center rounded-[8px] bg-brand-900 px-10 font-onest text-[16px] leading-[1.2] font-medium text-mist hover:bg-brand-800";
