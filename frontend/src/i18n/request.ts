import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";

export default getRequestConfig(async () => {
  const locale = (await cookies()).get("tahub_locale")?.value === "en" ? "en" : "fa";
  const messages = locale === "en"
    ? (await import("../../messages/en.json")).default
    : (await import("../../messages/fa.json")).default;
  return { locale, messages, timeZone: "Asia/Tehran" };
});
