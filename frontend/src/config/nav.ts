import { BookOpen, LibraryBig, LayoutDashboard, type LucideIcon } from "lucide-react";

export type NavItem = {
  title: "dashboard" | "courses" | "myCourses";
  href: string;
  icon: LucideIcon;
};

// Add new pages here as you build them
export const navItems: NavItem[] = [
  { title: "dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "myCourses", href: "/my-courses", icon: LibraryBig },
  { title: "courses", href: "/courses", icon: BookOpen },
];