import { getTranslations } from "next-intl/server";
import { BookOpen } from "lucide-react";
import CourseHero from "@/components/courses/course-hero";
import MyCourses from "@/components/courses/my-courses";

export default async function MyCoursesPage() {
  const t = await getTranslations("MyCourses");
  const courses = await getTranslations("Courses");

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <CourseHero title={t("title")} demo={courses("demo")} icon={BookOpen}>
        <p>{t("description")}</p>
      </CourseHero>
      <MyCourses />
    </section>
  );
}
