import type { Metadata } from "next";
import { SubscribeView } from "@/features/subscribe/components/subscribe-view";

export const metadata: Metadata = {
  title: "Plans | Business Owner Dashboard",
};

export default function SubscribePage() {
  return <SubscribeView />;
}
