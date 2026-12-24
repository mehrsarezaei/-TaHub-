"use client";

import { GraduationCap } from "lucide-react";
import { useTranslations } from "next-intl";
import { AccountMenu, useSessionUser } from "@/components/auth/session-gate";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navigationFor } from "@/config/nav";

export default function Topbar() {
  const t = useTranslations("Navigation");
  const navItems = navigationFor(useSessionUser()?.role);
  const pathname = usePathname();
  const current = navItems.find(({ href }) => pathname === href || pathname.startsWith(href + "/"));

  return (
    <header className="border-b border-[#D8E1E8] bg-white px-3 text-[#24384D] sm:px-8">
      <div className="mx-auto flex h-14 gap-3 max-w-5xl items-center justify-between md:h-20">
        <Link href="/dashboard" className="flex shrink-0 items-center gap-1.5 text-lg font-bold md:hidden">
          <GraduationCap aria-hidden="true" className="size-7 text-[#356AE6]" /> TAHub
        </Link>
        <div className="hidden items-center gap-3 text-lg font-bold md:flex">
          {current && <><current.icon aria-hidden="true" className="size-5 text-[#356AE6]" />{t(current.title)}</>}
        </div>
        <AccountMenu />
      </div>
      <nav className="grid grid-flow-col auto-cols-fr gap-1 pb-2 md:hidden">
        {navItems.map(({ title, href, icon: Icon }) => (
          <Link key={href} href={href} aria-current={current?.href === href ? "page" : undefined}
            className={`flex min-h-14 min-w-0 wrap-anywhere flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-center text-xs sm:text-sm ${current?.href === href ? "bg-[#EAF1FF] font-bold text-[#214FAF]" : "text-slate-600"}`}>
            <Icon aria-hidden className="size-5" />
            {t(title)}
          </Link>
        ))}
      </nav>
    </header>
  );
}
