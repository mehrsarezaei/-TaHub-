import { apiRequest } from "@/lib/api/client";
import { csrf, type SessionUser } from "@/lib/auth/session";

export type Language = "fa" | "en";
export const mockPreference = process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_DEMO_AUTH === "1";

function apply(language: Language) {
  document.cookie = "tahub_locale=" + language + "; Path=/; Max-Age=31536000; SameSite=Lax";
  return document.cookie.split(/;\s*/).includes("tahub_locale=" + language);
}

const localKey = (id: number) => "tahub.language." + id;

export function restoreLanguage(user: SessionUser) {
  let language = user.preferred_language;
  if (!mockPreference) {
    try {
      const saved = localStorage.getItem(localKey(user.id));
      if (saved === "en" || saved === "fa") language = saved;
    } catch { /* Private browsing may block storage. */ }
  }
  apply(language === "en" ? "en" : "fa");
}

export async function saveLanguage(user: SessionUser | null, language: Language) {
  if (user && mockPreference) {
    // Provisional mock only. The Django contract currently defines GET only.
    const result = await apiRequest<SessionUser>("auth/me/", {
      sameOrigin: true, method: "PATCH", csrfToken: await csrf(),
      body: { preferred_language: language, account_id: user.id },
    });
    if (result?.id !== user.id || result.preferred_language !== language) throw Error();
  } else if (user) {
    localStorage.setItem(localKey(user.id), language);
  }
  if (!apply(language)) throw Error();
}
