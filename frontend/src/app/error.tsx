"use client";

import { useTranslations } from "next-intl";
import { Feedback, feedbackAction } from "@/components/ui/feedback";

export default function PageError({ retry }: { retry: () => void }) {
  const t = useTranslations("Feedback");
  return (
    <main className="m-auto w-full max-w-xl p-5">
      <Feedback kind="error" message={t("pageError")}>
        <button type="button" className={feedbackAction} onClick={() => retry()}>{t("retry")}</button>
        <a className={feedbackAction} href="/dashboard">{t("home")}</a>
      </Feedback>
    </main>
  );
}
