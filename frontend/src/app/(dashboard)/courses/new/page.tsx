import { getTranslations } from "next-intl/server";
import { GraduationCap, NotebookPen } from "lucide-react";
import CourseHero from "@/components/courses/course-hero";
import { CoursePanel } from "@/components/courses/course-ui";
import CreateOfferingForm from "@/components/courses/create-offering-form";

export default async function NewCoursePage() {
  const t = await getTranslations("Courses");
  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <CourseHero title={t("create")} demo={t("demo")} icon={NotebookPen}
        back={{ href: "/dashboard", label: t("backToDashboard") }}>
        <p>{t("createDescription")}</p>
      </CourseHero>
      <CoursePanel title={t("professorFlow")} icon={GraduationCap}>
        <CreateOfferingForm />
      </CoursePanel>
    </section>
  );
}
