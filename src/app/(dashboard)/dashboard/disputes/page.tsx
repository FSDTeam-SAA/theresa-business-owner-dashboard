"use client";

import { DashboardHeader } from "@/components/layout/dashboard-header";
import { useEngagementList } from "@/features/reviews/api";
import { DisputesPage } from "@/features/disputes/disputes-page";
import { fullName, asRef } from "@/lib/format";

export default function Page() {
  const { data } = useEngagementList();
  const options = (data ?? [])
    .filter((e) => e.status === "active" || e.status === "completed")
    .map((e) => ({
      id: e._id,
      title: `${e.projectTitle || "Untitled project"} · ${fullName(asRef(e.bookkeeperId), "Bookkeeper")}`,
    }));
  return (
    <>
      <DashboardHeader
        title="Disputes"
        subtitle="Report a problem with a project and follow its resolution."
      />
      <DisputesPage options={options} />
    </>
  );
}
