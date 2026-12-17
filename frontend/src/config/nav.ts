import { LayoutDashboard, type LucideIcon } from "lucide-react";

export type NavItem = {
  title: "dashboard";
  href: string;
  icon: LucideIcon;
};

// Add new pages here as you build them
export const navItems: NavItem[] = [
  { title: "dashboard", href: "/dashboard", icon: LayoutDashboard },
];