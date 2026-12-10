"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, type KeyboardEvent } from "react";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { cn } from "@/lib/utils";
import { parseTab, type SettingsTab } from "../utils";
import { PasswordForm } from "./password-form";
import { ProfileTab } from "./profile-tab";

const TABS: { id: SettingsTab; label: string }[] = [
  { id: "profile", label: "Profile" },
  { id: "password", label: "Password" },
];

export function SettingsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const active = parseTab(searchParams.get("tab"));
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  function select(tab: SettingsTab) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", tab);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const keys: Record<string, number> = {
      ArrowRight: (index + 1) % TABS.length,
      ArrowLeft: (index - 1 + TABS.length) % TABS.length,
      Home: 0,
      End: TABS.length - 1,
    };
    if (!(event.key in keys)) return;
    event.preventDefault();
    const next = keys[event.key];
    tabRefs.current[next]?.focus();
    select(TABS[next].id);
  }

  return (
    <>
      <DashboardHeader
        title="Settings"
        subtitle="Manage your business profile and account security."
        titleClassName="font-medium"
        compact
      />
      <div className="mx-auto flex w-full max-w-[1534px] flex-col gap-6 px-4 py-6 sm:px-8">
        <div
          role="tablist"
          aria-label="Settings sections"
          className="flex w-full items-center gap-3 rounded-[8px] border border-brand-900 bg-white p-2 drop-shadow-[0px_4px_2px_rgba(82,114,255,0.1)] sm:gap-6"
        >
          {TABS.map((tab, index) => {
            const selected = tab.id === active;
            return (
              <button
                key={tab.id}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                type="button"
                role="tab"
                id={`settings-tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`settings-panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => select(tab.id)}
                onKeyDown={(event) => onKeyDown(event, index)}
                className={cn(
                  "flex h-[40px] min-w-0 flex-1 cursor-pointer items-center justify-center rounded-[4px] p-4 font-onest text-[16px] leading-[1.2] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400",
                  selected
                    ? "bg-brand-900 font-semibold text-mist"
                    : "bg-mist font-light text-brand-900 hover:bg-brand-50",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id={`settings-panel-${active}`}
          aria-labelledby={`settings-tab-${active}`}
        >
          {active === "profile" ? <ProfileTab /> : <PasswordForm />}
        </div>
      </div>
    </>
  );
}
