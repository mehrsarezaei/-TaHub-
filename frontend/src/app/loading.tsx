import { useTranslations } from "next-intl";
import { Feedback } from "@/components/ui/feedback";

export default function Loading() {
  const t = useTranslations("Session");
  return <div className="m-auto w-full max-w-xl p-5"><Feedback kind="loading" message={t("loading")} /></div>;
}
