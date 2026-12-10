"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef } from "react";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { pageBody } from "@/features/contracts/components/styles";
import { cn } from "@/lib/utils";
import { parseTab, REQUEST_TABS, type RequestsTab } from "../utils";
import { ContractSigningTab } from "./contract-signing-tab";
import { InterviewRequestsTab } from "./interview-requests-tab";
import { MeetingsTab } from "./meetings-tab";

const tabBase =
  "relative flex h-[40px] min-w-[107px] shrink-0 cursor-pointer items-center justify-center rounded-[4px] p-3 text-center font-onest text-[14px] leading-[1.2] whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 focus-visible:outline-none sm:min-w-[134px]";

export function RequestsView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const active = parseTab(searchParams.get("tab"));
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  function select(tab: RequestsTab) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", tab);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  function onKeyDown(event: React.KeyboardEvent, index: number) {
    const last = REQUEST_TABS.length - 1;
    const next =
      event.key === "ArrowRight"
        ? index === last ? 0 : index + 1
        : event.key === "ArrowLeft"
          ? index === 0 ? last : index - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (next === null) return;
    event.preventDefault();
    tabRefs.current[next]?.focus();
    select(REQUEST_TABS[next].value);
  }

  return (
    <>
      <DashboardHeader
        title="Requests"
        subtitle="Here is your hiring activity and AI match status."
      />
      <main className={pageBody}>
        <div
          role="tablist"
          aria-label="Hiring activity"
          className="flex flex-wrap items-center gap-4"
        >
          {REQUEST_TABS.map((tab, index) => {
            const selected = tab.value === active;
            return (
              <button
                key={tab.value}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                type="button"
                role="tab"
                id={`requests-tab-${tab.value}`}
                aria-selected={selected}
                aria-controls={selected ? `requests-panel-${tab.value}` : undefined}
                tabIndex={selected ? 0 : -1}
                onClick={() => select(tab.value)}
                onKeyDown={(event) => onKeyDown(event, index)}
                className={cn(
                  tabBase,
                  selected
                    ? "bg-brand-800 font-medium text-brand-50 drop-shadow-[0px_4px_3px_#0000001a]"
                    : "bg-[#5f72751a] font-light text-muted-text shadow-[inset_0px_4px_4px_0px_#9999991a] hover:bg-[#5f727526]",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
        <div
          role="tabpanel"
          id={`requests-panel-${active}`}
          aria-labelledby={`requests-tab-${active}`}
          className="flex flex-col gap-6"
        >
          {active === "requests" ? <InterviewRequestsTab /> : null}
          {active === "contracts" ? <ContractSigningTab /> : null}
          {active === "meetings" ? <MeetingsTab /> : null}
        </div>
      </main>
    </>
  );
}
