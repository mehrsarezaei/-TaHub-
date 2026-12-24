"use client";

import { Feedback, feedbackAction } from "@/components/ui/feedback";
import { rehearsal, useOfferings } from "./rehearsal";
import { useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { courseAction, CoursePanel } from "./course-ui";
import { ArrowRight, BookOpen, Search } from "lucide-react";
import { demoOfferings, demoTerm } from "@/lib/mock/courses";

export default function CourseList() {
  const t = useTranslations("Courses");
  const r = useTranslations("Rehearsal");
  const remote = useOfferings();
  const [query, setQuery] = useState("");
  const q = query.trim().toLocaleLowerCase();
  const offerings = (rehearsal ? remote.items ?? [] : demoOfferings).filter(({ course, professor }) =>
    [course.code, t(course.title), rehearsal ? professor : t(professor)].some((value) => value.toLocaleLowerCase().includes(q))
  );
  if (rehearsal && !remote.items) return <p role="status">{r(remote.failed ? "failure" : "loading")}</p>;
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-[#B9C9D8] bg-white p-3 shadow-sm sm:px-5">
        <label htmlFor="course-search" className="sr-only">{t("search")}</label>
        <div className="flex min-h-12 min-w-0 flex-1 basis-56 items-center gap-3 rounded-xl bg-[#F5F7FA] px-4 focus-within:ring-2 focus-within:ring-[#356AE6]">
          <Search aria-hidden="true" className="size-5 shrink-0 text-[#355A7A]" />
          <input id="course-search" type="search" dir="auto" value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="auth-bidi-input min-h-12 min-w-0 flex-1 bg-transparent placeholder:text-[#52677A] focus:outline-none"
            placeholder={t("searchPlaceholder")} />
        </div>
        <p className="text-sm font-bold text-[#355A7A]" role="status">{t("resultCount", { count: offerings.length })}</p>
      </div>
      {offerings.length === 0 ? (
        <Feedback kind="empty" message={t("noResults")}>
          {query && <button type="button" className={feedbackAction} onClick={() => setQuery("")}>{t("resetFilters")}</button>}
        </Feedback>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {offerings.map(({ id, course, professor, enrollmentOpen }) => (
            <CoursePanel key={id} title={t(course.title)} icon={BookOpen}
              meta={
                <span className={enrollmentOpen ? "rounded-full bg-emerald-50 px-3 py-1 text-sm text-emerald-800" : "rounded-full bg-orange-50 px-3 py-1 text-sm text-orange-900"}>
                  {t(enrollmentOpen ? "open" : "closed")}
                </span>
              }>
              <dl className="flex flex-wrap justify-between gap-4 rounded-2xl bg-[#F5F7FA] p-4 text-sm">
                <div><dt className="text-[#52677A]">{t("courseCode")}</dt><dd className="mt-1"><bdi dir="ltr">{course.code}</bdi></dd></div>
                <div><dt className="text-[#52677A]">{t("professor")}</dt><dd className="mt-1">{rehearsal ? <bdi>{professor}</bdi> : t(professor)}</dd></div>
                <div><dt className="text-[#52677A]">{t("term")}</dt><dd className="mt-1"><bdi dir="ltr">{demoTerm}</bdi></dd></div>
              </dl>
              <Link href={`/courses/${id}`} className={`mt-auto ${courseAction}`}>
                <span>{t("details")}<span className="sr-only"> — {t(course.title)}</span></span>
                <ArrowRight aria-hidden="true" className="size-5 rtl:rotate-180" />
              </Link>
            </CoursePanel>
          ))}
        </div>
      )}
    </>
  );
}
