"use client";

import Link from "next/link";
import { ArrowRight, CalendarDays, BookOpen, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSessionUser } from "@/components/auth/session-gate";
import { Notice, useRead } from "@/components/courses/course-state";
import { Feedback, feedbackAction } from "@/components/ui/feedback";
import {
  mockClassroom,
  pagePath,
  type Term,
  type Page,
  type Offering,
} from "@/lib/api/courses";
import type { SessionUser } from "@/lib/auth/session";

export default function CurrentTerm() {
  const user = useSessionUser();
  const terms = useRead<{ results: Term[] }>("terms/");
  const l = useTranslations("LiveCourses");
  if (!user) return null;
  if (!terms.data) return <Notice error={terms.error} retry={terms.retry} />;
  const active = terms.data.results.find((term) => term.is_active);
  if (!active) return <Feedback kind="empty" message={l("invalidTerm")} />;
  return <TermCourses user={user} term={active} />;
}

function TermCourses({ user, term }: { user: SessionUser; term: Term }) {
  const t = useTranslations("Workspace");
  const c = useTranslations("Classroom");
  const a = useTranslations("Admin");
  const admin = user.role === "admin";
  const teaching = user.role === "professor";
  const { data, error, retry } = useRead<Page<Offering>>(
    pagePath(admin ? "offerings/" : "my/offerings/", 1, "", String(term.id)),
  );
  return (
    <section className="rounded-3xl border border-[#CBD7E3] bg-white p-4 text-[#24384D] shadow-sm sm:p-6">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-2 text-sm text-slate-600">
            <CalendarDays size={17} aria-hidden /> {t("current")}{" "}
            <bdi>{term.code}</bdi>
          </div>
          <h2 className="text-xl font-bold">
            {t(admin ? "available" : teaching ? "managing" : "studying")}
          </h2>
        </div>
        <Link
          className={feedbackAction}
          href={admin ? "/courses" : "/my-courses"}
        >
          {t("all")}
        </Link>
      </header>
      {!data ? (
        <Notice error={error} retry={retry} />
      ) : !data.results.length ? (
        <Feedback kind="empty" message={t(admin ? "managed" : "none")} />
      ) : (
        <ul className="divide-y divide-slate-200">
          {data.results.slice(0, 4).map((row) => (
            <li key={row.id}>
              <Link
                href={"/courses/" + row.id}
                className="group flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-blue-50"
              >
                <BookOpen
                  aria-hidden
                  className="size-10 shrink-0 rounded-xl bg-blue-50 p-2 text-blue-700"
                />
                <div className="min-w-0 flex-1 wrap-anywhere">
                  <strong>{row.course.name}</strong>
                  <div className="text-sm text-slate-600">
                    <bdi>{row.course.code}</bdi>
                    {!teaching && (
                      <>
                        {" "}
                        · <bdi>{row.professor.full_name}</bdi>
                      </>
                    )}
                    {row.is_cancelled && (
                      <span className="ms-2 text-red-800">
                        {c("cancelled")}
                      </span>
                    )}
                  </div>
                </div>
                <ArrowRight
                  aria-hidden
                  size={18}
                  className="shrink-0 text-blue-700 rtl:rotate-180"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {admin && (
        <nav aria-label={a("title")} className="mt-4 flex flex-wrap gap-2">
          {(mockClassroom
            ? ["accounts", "bulletins", "invite-codes", "terms"]
            : ["invite-codes", "terms"]
          ).map((section) => (
            <Link
              key={section}
              href={"/admin?section=" + section}
              className="inline-flex min-h-11 items-center rounded-xl bg-blue-50 px-4 font-bold text-blue-800 hover:bg-blue-100"
            >
              {a(section)}
            </Link>
          ))}
        </nav>
      )}
      {mockClassroom && (
        <Link
          className="mt-4 inline-flex min-h-11 items-center gap-2 font-bold text-blue-800 hover:underline"
          href={teaching ? "/professors/" + user.id : "/professors"}
        >
          <Users size={18} aria-hidden /> {t(teaching ? "office" : "faculty")}
        </Link>
      )}
    </section>
  );
}
