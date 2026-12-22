"use client";

import { GraduationCap } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSessionUser } from "@/components/auth/session-gate";
import { navigationFor } from "@/config/nav";
import { cn } from "@/lib/utils";

export default function Sidebar() {
  const t = useTranslations("Navigation");
  const navItems = navigationFor(useSessionUser()?.role);
  const pathname = usePathname();

  return (
    <aside className="hidden w-52 shrink-0 bg-[#24384D] text-white md:block xl:w-60">
      <div className="sticky top-0">
        <Link href="/dashboard" className="flex h-20 items-center gap-3 border-b border-white/10 px-6 text-xl font-bold">
          <span className="grid size-11 place-items-center rounded-xl bg-[#EAF1F8] text-[#24384D] shadow-lg">
            <GraduationCap aria-hidden="true" className="size-6" />
          </span>
          TAHub
          <span aria-hidden="true" className="size-2 rounded-full bg-[#F08B3E] shadow-[0_0_12px_#F08B3E]" />
        </Link>
        <nav className="space-y-2 px-4 py-6">
          {navItems.map(({ title, href, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(href + "/");
            return (
              <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}
                className={cn(
                  "flex min-h-12 items-center gap-3 rounded-xl border-s-4 px-3 focus-visible:outline-2 focus-visible:outline-white",
                  active ? "border-[#FF9848] bg-white/10 font-bold" : "border-transparent text-[#D3DDE7] hover:bg-white/5"
                )}>
                <Icon aria-hidden="true" className={cn("size-5", active && "text-[#FFAD6C]")} />
                {t(title)}
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
