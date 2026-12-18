"use client";

import { ArrowRight } from "lucide-react";
import { courseAction, courseField } from "./course-ui";
import { useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { demoCourses, demoTerm } from "@/lib/mock/courses";

export default function CreateOfferingForm() {
  const t = useTranslations("Courses");
  const [courseId, setCourseId] = useState("");
  const [error, setError] = useState(false);
  const [pending, setPending] = useState(false);
  const selectRef = useRef<HTMLSelectElement>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const valid = demoCourses.some((course) => course.id === courseId);
    setError(!valid);
    setPending(valid);
    if (!valid) selectRef.current?.focus();
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <label htmlFor="reference-course" className="mb-2 block font-bold">{t("referenceCourse")}</label>
          <select ref={selectRef} id="reference-course" required value={courseId} aria-invalid={error}
            aria-describedby={error ? "course-required" : undefined}
            onChange={(e) => { setCourseId(e.target.value); setError(false); setPending(false); }}
            className={courseField}>
            <option value="">{t("selectCourse")}</option>
            {demoCourses.map((course) => <option key={course.id} value={course.id}>{t(course.title)} — ⁦{course.code}⁩</option>)}
          </select>
          {error && <p role="alert" id="course-required" className="mt-2 text-sm text-red-700">{t("courseRequired")}</p>}
        </div>
        <div>
          <p className="mb-2 font-bold">{t("currentTerm")}</p>
          <p className="flex min-h-13 items-center rounded-xl border-2 border-[#D8E1E8] bg-[#F5F7FA] px-4"><bdi dir="ltr">{demoTerm}</bdi></p>
          <p className="mt-2 text-sm text-[#52677A]">{t("termHint")}</p>
        </div>
      </div>
      <button type="submit" className={courseAction}>
        {t("createSubmit")}
        <ArrowRight aria-hidden="true" className="size-5 rtl:rotate-180" />
      </button>
      {pending && <p role="status" className="rounded-xl bg-blue-50 p-3 text-sm leading-7 text-blue-900">{t("createPending")}</p>}
    </form>
  );
}
