import { liveCourses } from "@/lib/api/courses";
import { LiveCourseList } from "@/components/courses/live-courses";
import { getTranslations } from "next-intl/server";
import { BookOpen } from "lucide-react";
import CourseHero from "@/components/courses/course-hero";
import MyCourses from "@/components/courses/my-courses";

export default async function MyCoursesPage() {
  const t = await getTranslations("MyCourses");
  const courses = await getTranslations("Courses");

  const live = await getTranslations("LiveCourses");
  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <CourseHero title={t("title")} demo={liveCourses ? live("connected") : courses("demo")} icon={BookOpen}>
        <p>{t("description")}</p>
      </CourseHero>
      {liveCourses ? <LiveCourseList mine /> : <MyCourses />}
    </section>
  );
}

// The session gate waits for client-side authentication before rendering this route.
export const instant = false;
