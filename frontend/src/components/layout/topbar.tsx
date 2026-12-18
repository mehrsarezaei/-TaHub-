"use client";

import { GraduationCap, LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navItems } from "@/config/nav";

export default function Topbar() {
  const t = useTranslations("Navigation");
  const pathname = usePathname();
  const current = navItems.find(({ href }) => pathname === href || pathname.startsWith(href + "/"));

  return (
    <header className="border-b border-[#D8E1E8] bg-white px-5 text-[#24384D] sm:px-8">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between md:h-20">
        <Link href="/dashboard" className="flex items-center gap-2 text-xl font-bold md:hidden">
          <GraduationCap aria-hidden="true" className="size-7 text-[#356AE6]" /> TAHub
        </Link>
        <div className="hidden items-center gap-3 text-lg font-bold md:flex">
          {current && <><current.icon aria-hidden="true" className="size-5 text-[#356AE6]" />{t(current.title)}</>}
        </div>
        <Link href="/login" className="flex min-h-11 items-center gap-2 rounded-xl border border-[#CBD7E3] px-4 text-sm hover:bg-[#EEF3F8]">
          <LogOut aria-hidden="true" className="size-4 rtl:rotate-180" />{t("logout")}
        </Link>
      </div>
      <nav className="flex flex-wrap gap-5 md:hidden">
        {navItems.map(({ title, href }) => (
          <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}
            className={`border-b-[3px] py-3 text-sm ${current?.href === href ? "border-[#F08B3E] font-bold" : "border-transparent"}`}>
            {t(title)}
          </Link>
        ))}
      </nav>
    </header>
  );
}
