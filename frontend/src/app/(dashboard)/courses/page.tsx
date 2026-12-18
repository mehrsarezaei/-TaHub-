import { getTranslations } from "next-intl/server";
import { LibraryBig } from "lucide-react";
import CourseList from "@/components/courses/course-list";
import CourseHero from "@/components/courses/course-hero";

export default async function CoursesPage() {
  const t = await getTranslations("Courses");
  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <CourseHero title={t("browse")} demo={t("demo")} icon={LibraryBig}>
        <p>{t("browseDescription")}</p>
      </CourseHero>
      <CourseList />
    </section>
  );
}
