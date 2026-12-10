export type DashboardNavItem = {
  label: string;
  icon: string;
  href: string;
  iconSize?: number;
};

const icon = (name: string) => `/images/dashboard/nav/${name}.svg`;

// Order and icons follow the Figma "Business Owner Dashboard" sidebar component.
export const dashboardNavItems: DashboardNavItem[] = [
  {
    label: "Dashboard Overview",
    href: "/dashboard",
    icon: icon("dashboard"),
    iconSize: 28,
  },
  {
    label: "Matched Bookkeepers",
    href: "/dashboard/matches",
    icon: icon("matched"),
  },
  { label: "Reviews", href: "/dashboard/reviews", icon: icon("reviews") },
  { label: "Contracts", href: "/dashboard/contracts", icon: icon("contracts") },
  { label: "Requests", href: "/dashboard/requests", icon: icon("requests") },
  { label: "Messages", href: "/dashboard/messages", icon: icon("messages") },
  { label: "Payments", href: "/dashboard/payments", icon: icon("payments") },
  { label: "Settings", href: "/dashboard/settings", icon: icon("settings") },
];

export function isNavItemActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}
