import { liveCourses } from "@/lib/api/courses";
import { LiveCreateOffering } from "@/components/courses/live-courses";
import { getTranslations } from "next-intl/server";
import { GraduationCap, NotebookPen } from "lucide-react";
import CourseHero from "@/components/courses/course-hero";
import { CoursePanel } from "@/components/courses/course-ui";
import CreateOfferingForm from "@/components/courses/create-offering-form";

export default async function NewCoursePage() {
  const t = await getTranslations("Courses");
  const live = await getTranslations("LiveCourses");
  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <CourseHero title={t("create")} demo={liveCourses ? live("connected") : t("demo")} icon={NotebookPen}
        back={{ href: "/dashboard", label: t("backToDashboard") }}>
        <p>{t("createDescription")}</p>
      </CourseHero>
      <CoursePanel title={t("professorFlow")} icon={GraduationCap}>
        {liveCourses ? <LiveCreateOffering /> : <CreateOfferingForm />}
      </CoursePanel>
    </section>
  );
}

// The session gate waits for client-side authentication before rendering this route.
export const instant = false;
