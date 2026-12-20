"use client";

import { rehearsal, useOfferings } from "./rehearsal";
import { useState } from "react";
import { useSessionUser } from "@/components/auth/session-gate";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, BookOpen, GraduationCap, LibraryBig } from "lucide-react";
import { demoTerm, getPreviewCourses, previewTerms, type PreviewRole } from "@/lib/mock/courses";
import { CoursePanel, courseField } from "./course-ui";

export default function MyCourses() {
  const t = useTranslations("MyCourses");
  const courses = useTranslations("Courses");
  const user = useSessionUser();
  const r = useTranslations("Rehearsal");
  const remote = useOfferings(true);
  const [previewRole, setRole] = useState<PreviewRole>("student");
  const role = user && user.role !== "admin" ? user.role : previewRole;
  const [term, setTerm] = useState<string>(demoTerm);
  const items = rehearsal
    ? (remote.items ?? []).filter(row => term === "all" || row.term === term)
    : getPreviewCourses(role, term);
  const student = role === "student";

  if (rehearsal && !remote.items) return <p role="status">{r(remote.failed ? "failure" : "loading")}</p>;
  return (
    <>
      <div className="flex flex-wrap items-end gap-4 rounded-3xl border-2 border-[#B9C9D8] bg-white p-5 text-[#24384D] shadow-sm">
        {!user && <fieldset className="min-w-0 flex-1 basis-56">
          <legend className="mb-2 font-bold">{t("view")}</legend>
          <div className="flex rounded-xl bg-[#EEF3F8] p-1">
            {(["student", "professor"] as const).map((value) => (
              <button key={value} type="button" aria-pressed={role === value}
                onClick={() => setRole(value)}
                className={`min-h-11 flex-1 rounded-lg px-2 font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#356AE6] ${role === value ? "bg-[#24384D] text-white shadow-sm" : "hover:bg-white"}`}>
                {courses(value === "student" ? "studentFlow" : "professorFlow")}
              </button>
            ))}
          </div>
        </fieldset>}
        <label className="min-w-0 flex-1 basis-52">
          <span className="mb-2 block font-bold">{courses("term")}</span>
          <select className={courseField} value={term} onChange={(event) => setTerm(event.target.value)}>
            {(rehearsal ? [demoTerm] : previewTerms).map((value) => (
              <option key={value} value={value}>
                {value === demoTerm ? courses("currentTerm") + " — " : ""}{"\u2066"}{value}{"\u2069"}
              </option>
            ))}
            <option value="all">{t("all")}</option>
          </select>
        </label>
        <Link href={student ? "/courses" : "/courses/new"}
          className="inline-flex min-h-13 items-center justify-center gap-3 rounded-xl bg-[#305FD0] px-5 font-bold text-white hover:bg-[#244EA9] max-sm:w-full">
          {courses(student ? "browse" : "create")}
          <ArrowRight aria-hidden="true" className="size-5 rtl:rotate-180" />
        </Link>
      </div>
      <p role="status" className="sr-only">{courses("resultCount", { count: items.length })}</p>
      {items.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-[#B9C9D8] bg-white p-8 text-center text-[#24384D]">
          <LibraryBig aria-hidden="true" className="mx-auto mb-4 size-10 text-[#355A7A]" />
          <p>{t(student ? "emptyStudent" : "emptyProfessor")}</p>
          {!rehearsal && <button type="button" onClick={() => setTerm("all")} className="mt-4 min-h-11 px-3 font-bold text-[#305FD0] underline">
            {t("all")}
          </button>}
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {items.map((item) => (
            <CoursePanel key={item.id} title={courses(item.course.title)} icon={student ? BookOpen : GraduationCap}
              meta={<span className="rounded-full bg-[#EEF3F8] px-3 py-1 text-sm font-bold text-[#355A7A]">
                {item.term !== demoTerm ? t("archived") : t(student ? "joined" : "teaching")}
              </span>}>
              <dl className="flex flex-wrap justify-between gap-4 rounded-2xl bg-[#F5F7FA] p-4 text-sm">
                <div><dt className="text-[#52677A]">{courses("courseCode")}</dt><dd><bdi dir="ltr">{item.course.code}</bdi></dd></div>
                <div><dt className="text-[#52677A]">{courses("term")}</dt><dd><bdi dir="ltr">{item.term}</bdi></dd></div>
                {student ? (
                  <div><dt className="text-[#52677A]">{courses("professor")}</dt><dd>{rehearsal ? <bdi>{item.professor}</bdi> : courses(item.professor)}</dd></div>
                ) : (
                  <div><dt className="text-[#52677A]">{courses("join")}</dt><dd>{courses(item.enrollmentOpen ? "open" : "closed")}</dd></div>
                )}
              </dl>
              {rehearsal && <Link className="font-bold text-[#305FD0] underline" href={`/courses/${item.id}`}>{courses("details")}</Link>}
            </CoursePanel>
          ))}
        </div>
      )}
    </>
  );
}
