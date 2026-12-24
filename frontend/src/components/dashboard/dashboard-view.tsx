"use client";

import CurrentTerm from "./current-term";
import { liveCourses } from "@/lib/api/courses";
import { useTranslations } from "next-intl";
import { useSessionUser } from "@/components/auth/session-gate";
import Link from "next/link";
import { ArrowRight, Settings, BookOpen, GraduationCap, Sparkles } from "lucide-react";

const paths = [
  { href: "/courses", icon: BookOpen, title: "studentFlow", description: "studentDescription", action: "browse" },
  { href: "/courses/new", icon: GraduationCap, title: "professorFlow", description: "professorDescription", action: "create" },
] as const;

function ReadingIllustration() {
  return (
    <div aria-hidden="true" dir="ltr" className="relative hidden h-52 w-60 shrink-0 items-center justify-center lg:flex">
      <div className="absolute size-52 rounded-full border border-white/10 bg-white/5 ring-[20px] ring-white/[.025]" />
      <Sparkles className="absolute start-3 top-12 size-6 text-[#FFAD6C]" />
      <Sparkles className="absolute end-3 top-24 size-4 text-blue-200" />
      <div className="auth-float-one relative flex flex-col items-center drop-shadow-xl">
        <GraduationCap className="mb-1 size-24 -rotate-12 fill-[#355A7A] text-[#FFD3AA]" strokeWidth={1.4} />
        {["w-32 border-[#FF9848]", "w-40 border-[#719AFF]", "w-36 border-[#F08B3E]"].map((style) => (
          <span key={style} className={`relative h-6 rounded-s-full rounded-e-sm border-y-4 border-s-[12px] bg-[#FFF7EB] ${style}`}>
            <span className="absolute inset-x-1 top-1.5 h-px bg-[#D9CBB8]" />
          </span>
        ))}
      </div>
    </div>
  );
}

const adminPaths = [
  { href: "/admin", icon: Settings, title: "adminTitle", description: "adminDescription", action: "adminAction" },
  { href: "/courses/new", icon: GraduationCap, title: "delegateTitle", description: "delegateDescription", action: "create" },
] as const;

export default function DashboardPage() {
  const t = useTranslations("Courses");
  const user = useSessionUser();
  const w = useTranslations("Workspace");
  const role = useTranslations("Session");
  const visible = user?.role === "admin" ? adminPaths : paths.filter((path) =>
    !user || (user.role === "student" ? path.href === "/courses" : path.href === "/courses/new")
  );

  return (
    <section className="mx-auto max-w-5xl space-y-4 sm:space-y-6">
      <header className="auth-enter relative isolate flex items-center justify-between gap-6 overflow-hidden rounded-[1.75rem] bg-[#24384D] px-5 py-5 sm:py-8 text-white shadow-xl shadow-[#24384D]/10 sm:px-10 lg:px-12">
        <div aria-hidden="true" className="auth-orb auth-orb-one -z-10" />
        <div aria-hidden="true" className="auth-orb auth-orb-two -z-10" />
        <div aria-hidden="true" className="auth-grid absolute inset-0 -z-10 opacity-60" />
        <div className="min-w-0 max-w-lg wrap-anywhere">
          {user && <p className="mb-3 flex flex-wrap items-center gap-2 text-blue-100">
            <span className="rounded-full bg-white/10 px-3 py-1 text-sm">{role(user.role)}</span>
            <bdi>{user.full_name}</bdi>
          </p>}
          <h1 className="text-2xl font-bold leading-relaxed sm:text-3xl">
            {t("dashboardTitle")}
            <span className="auth-tagline-3d mt-1 block text-4xl font-black leading-snug sm:text-5xl">{t("welcomeAccent")}</span>
          </h1>
          <p className="mt-3 leading-7 text-[#D3DDE7]">{user ? w(user.role) : t("dashboardDescription")}</p>
        </div>
        <ReadingIllustration />
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {liveCourses && user && <div className={user.role === "admin" ? "lg:col-span-2" : "min-w-0"}><CurrentTerm /></div>}
        {visible.map(({ href, icon: Icon, title, description, action }) => (
          <article key={href} className="auth-enter auth-delay-1 flex">
            <Link href={href} className="group relative flex w-full flex-col overflow-hidden rounded-2xl sm:rounded-[1.75rem] border border-[#CBD7E3] bg-white p-4 text-[#24384D] shadow-[0_24px_70px_-35px_rgba(36,56,77,0.35)] transition duration-300 hover:border-[#7597C2] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#356AE6] motion-safe:hover:-translate-y-1 motion-reduce:transition-none sm:p-8">
              <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-[#F08B3E] via-[#356AE6] to-[#24384D]" />
              <div className="flex items-center gap-4">
                <span className="grid size-13 shrink-0 place-items-center rounded-2xl bg-[#24384D] text-white shadow-lg shadow-[#24384D]/20">
                  <Icon aria-hidden="true" className="size-6" />
                </span>
                <h2 className="text-xl sm:text-2xl font-bold">{t(title)}
                  <span aria-hidden="true" className="mt-2 block h-1 w-10 rounded-full bg-[#F08B3E]" />
                </h2>
              </div>
              <p className="my-3 flex-1 leading-8 text-[#52677A]">{t(description)}</p>
              <span className="flex min-h-12 items-center justify-between gap-2 rounded-xl bg-[#305FD0] px-5 font-bold text-white group-hover:bg-[#244EA9]">
                {t(action)}
                <ArrowRight aria-hidden="true" className="size-5 rtl:rotate-180" />
              </span>
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
