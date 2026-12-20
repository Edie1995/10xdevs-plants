import type { MessageKey } from "@/lib/i18n";

export type AppRouteKey = "dashboard" | "plants";

export interface AppNavItemVM {
  key: AppRouteKey;
  labelKey: MessageKey;
  href: string;
  ariaLabelKey?: MessageKey;
  icon?: "home" | "leaf";
}

export const appNavItems: AppNavItemVM[] = [
  {
    key: "dashboard",
    labelKey: "nav.dashboard",
    href: "/app/dashboard",
    ariaLabelKey: "nav.dashboardAria",
    icon: "home",
  },
  {
    key: "plants",
    labelKey: "nav.plants",
    href: "/app/plants",
    ariaLabelKey: "nav.plantsAria",
    icon: "leaf",
  },
];
