import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Sparkles, type LucideIcon } from "lucide-react";

type Props = {
  title: string;
  demo: string;
  icon: LucideIcon;
  children: ReactNode;
  back?: { href: string; label: string };
};

export default function CourseHero({ title, demo, icon: Icon, children, back }: Props) {
  return (
    <header className="auth-enter relative isolate flex items-center justify-between gap-6 overflow-hidden rounded-2xl sm:rounded-[1.75rem] bg-[#24384D] px-5 py-4 sm:py-7 text-white shadow-xl shadow-[#24384D]/10 sm:px-10 lg:px-12">
      <div aria-hidden="true" className="auth-orb auth-orb-one -z-10" />
      <div aria-hidden="true" className="auth-orb auth-orb-two -z-10" />
      <div aria-hidden="true" className="auth-grid absolute inset-0 -z-10 opacity-60" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
          {back && (
            <Link href={back.href} className="inline-flex min-h-11 items-center gap-2 rounded-lg underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-white">
              <ArrowLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
              {back.label}
            </Link>
          )}
          <span className="text-[#D3DDE7]">{demo}</span>
        </div>
        <h1 className="auth-tagline-3d mt-1 text-2xl font-black leading-relaxed wrap-anywhere sm:text-4xl">{title}</h1>
        <div className="mt-2 leading-7 text-[#E7EDF4]">{children}</div>
      </div>
      <div aria-hidden="true" className="relative hidden size-40 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 ring-[16px] ring-white/[.025] lg:grid">
        <Sparkles className="absolute start-0 top-3 size-6 text-[#FFAD6C]" />
        <Sparkles className="absolute end-0 bottom-5 size-4 text-blue-200" />
        <div className="auth-float-one">
          <div className="-rotate-6 rounded-3xl border-4 border-[#FFD3AA] bg-[#355A7A] p-4 shadow-[5px_6px_0_#719AFF,10px_12px_0_#162B42]">
            <Icon className="size-16 text-[#FFF0DA]" strokeWidth={1.6} />
          </div>
        </div>
      </div>
    </header>
  );
}
