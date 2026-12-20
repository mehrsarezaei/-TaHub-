import { liveCourses } from "@/lib/api/courses";
import { LiveCourseDetails } from "@/components/courses/live-courses";
import RehearsalDetails from "@/components/courses/rehearsal-details";
import { getTranslations } from "next-intl/server";
import { notFound, redirect } from "next/navigation";
import { BookOpen, KeyRound, LockKeyhole } from "lucide-react";
import CourseHero from "@/components/courses/course-hero";
import { CoursePanel } from "@/components/courses/course-ui";
import { demoOfferings, demoTerm } from "@/lib/mock/courses";
import JoinForm from "@/components/courses/join-form";

// SessionGate intentionally defers this page until the browser verifies the account.
export const instant = false;

export function generateStaticParams() {
  if (liveCourses) return [{ id: "1" }];
  return demoOfferings.map(({ id }) => ({ id }));
}

export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_DEMO_AUTH === "1") {
    return <RehearsalDetails key={id} id={id} />;
  }
  if (liveCourses) {
    if (demoOfferings.some(item => item.id === id)) redirect("/courses");
    if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) notFound();
    return <LiveCourseDetails key={id} id={id} />;
  }
  const offering = demoOfferings.find((item) => item.id === id);
  if (!offering) notFound();
  const t = await getTranslations("Courses");
  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <CourseHero title={t(offering.course.title)} demo={t("demo")} icon={BookOpen}
        back={{ href: "/courses", label: t("backToCourses") }}>
        <dl className="flex flex-wrap gap-x-9 gap-y-2 text-sm">
          <div><dt className="text-slate-300">{t("courseCode")}</dt><dd className="mt-1"><bdi dir="ltr">{offering.course.code}</bdi></dd></div>
          <div><dt className="text-slate-300">{t("professor")}</dt><dd className="mt-1">{t(offering.professor)}</dd></div>
          <div><dt className="text-slate-300">{t("term")}</dt><dd className="mt-1"><bdi dir="ltr">{demoTerm}</bdi></dd></div>
        </dl>
      </CourseHero>
      {offering.enrollmentOpen ? (
        <CoursePanel title={t("join")} icon={KeyRound}>
          <JoinForm />
        </CoursePanel>
      ) : (
        <CoursePanel title={t("closed")} icon={LockKeyhole}>
          <p className="rounded-xl border-s-4 border-[#F08B3E] bg-[#FFF5EC] p-4 leading-7 text-[#684021]">
            {t("closedDescription")}
          </p>
        </CoursePanel>
      )}
    </section>
  );
}
