import { liveCourses } from "@/lib/api/courses";
import { LiveCourseList } from "@/components/courses/live-courses";
import { getTranslations } from "next-intl/server";
import { LibraryBig } from "lucide-react";
import CourseList from "@/components/courses/course-list";
import CourseHero from "@/components/courses/course-hero";

export default async function CoursesPage() {
  const t = await getTranslations("Courses");
  const live = await getTranslations("LiveCourses");
  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <CourseHero title={t("browse")} demo={liveCourses ? live("connected") : t("demo")} icon={LibraryBig}>
        <p>{liveCourses ? live("browseDescription") : t("browseDescription")}</p>
      </CourseHero>
      {liveCourses ? <LiveCourseList /> : <CourseList />}
    </section>
  );
}

// The session gate waits for client-side authentication before rendering this route.
export const instant = false;
