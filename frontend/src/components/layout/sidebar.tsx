"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navItems } from "@/config/nav";
import { cn } from "@/lib/utils";

export default function Sidebar() {
  const t = useTranslations("Navigation");
  const pathname = usePathname();

  return (
    <aside className="hidden w-60 shrink-0 border-e bg-background md:block">
      <div className="flex h-14 items-center border-b px-4 font-semibold">TAHub</div>
      <nav className="space-y-1 p-2">
        {navItems.map(({ title, href, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted",
              pathname.startsWith(href) && "bg-muted font-medium"
            )}
          >
            <Icon className="h-4 w-4" />
            {t(title)}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
