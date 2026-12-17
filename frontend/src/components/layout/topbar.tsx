import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default async function Topbar() {
  const t = await getTranslations("Navigation");
  return (
    <header className="flex h-14 items-center justify-between border-b bg-background px-4">
      <h1 className="text-sm font-medium">{t("dashboard")}</h1>
      <Button asChild variant="outline" size="sm">
        <Link href="/login">{t("logout")}</Link>
      </Button>
    </header>
  );
}