import { BookOpen, LayoutDashboard, type LucideIcon } from "lucide-react";

export type NavItem = {
  title: "dashboard" | "courses";
  href: string;
  icon: LucideIcon;
};

// Add new pages here as you build them
export const navItems: NavItem[] = [
  { title: "dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "courses", href: "/courses", icon: BookOpen },
];