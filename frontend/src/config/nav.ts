import { Languages, Settings, BookOpen, LibraryBig, LayoutDashboard, type LucideIcon } from "lucide-react";

export type NavItem = {
  title: "dashboard" | "courses" | "myCourses" | "admin" | "settings";
  href: string;
  icon: LucideIcon;
};

// Add new pages here as you build them
export const navItems: NavItem[] = [
  { title: "dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "myCourses", href: "/my-courses", icon: LibraryBig },
  { title: "courses", href: "/courses", icon: BookOpen },
];
export function navigationFor(role?: string): NavItem[] {
  const items: NavItem[] = role === "admin"
    ? [...navItems.filter(item => item.href !== "/my-courses"), { title: "admin", href: "/admin", icon: Settings }]
    : navItems;
  return [...items, { title: "settings", href: "/settings", icon: Languages }];
}
