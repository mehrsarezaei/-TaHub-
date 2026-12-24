import Link from "next/link";
import { useTranslations } from "next-intl";
import { Feedback, feedbackAction } from "@/components/ui/feedback";

export default function NotFound() {
  const t = useTranslations("Feedback");
  return (
    <main className="m-auto w-full max-w-xl space-y-4 p-5">
      <h1 dir="ltr" className="text-center text-5xl font-bold text-[#24384D]">404</h1>
      <Feedback kind="empty" message={t("missing")}>
        <Link href="/dashboard" className={feedbackAction}>{t("home")}</Link>
      </Feedback>
    </main>
  );
}
