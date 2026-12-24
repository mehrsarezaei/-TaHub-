import { Users, Languages, Settings, BookOpen, LibraryBig, LayoutDashboard, type LucideIcon } from "lucide-react";

export type NavItem = {
  title: "professors" | "dashboard" | "courses" | "myCourses" | "admin" | "settings";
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
  if (role && process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_DEMO_AUTH === "1") {
    return [...items, { title: "professors", href: "/professors", icon: Users }, { title: "settings", href: "/settings", icon: Languages }];
  }
  return [...items, { title: "settings", href: "/settings", icon: Languages }];
}
