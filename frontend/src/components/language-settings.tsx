"use client";

import { Feedback } from "@/components/ui/feedback";
import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, Languages } from "lucide-react";
import { useSessionUser } from "@/components/auth/session-gate";
import { mockPreference, saveLanguage, type Language } from "@/i18n/preference";

export default function LanguageSettings() {
  const locale = useLocale();
  const user = useSessionUser();
  const t = useTranslations("Settings");
  const [choice, choose] = useState<Language>(locale === "en" ? "en" : "fa");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || choice === locale) return;
    setBusy(true);
    setFailed(false);
    try {
      await saveLanguage(user, choice);
      window.location.reload();
    } catch {
      setBusy(false);
      setFailed(true);
    }
  }

  return (
    <section className="mx-auto max-w-2xl space-y-5">
      <h1 className="border-s-4 border-orange-400 ps-3 text-2xl font-bold">{t("title")}</h1>
      <form onSubmit={submit} className="rounded-2xl border border-[#CBD7E3] bg-white p-5 shadow-sm sm:p-8">
        <fieldset disabled={busy} className="min-w-0 space-y-5">
          <legend className="flex items-center gap-3 text-xl font-bold">
            <Languages aria-hidden className="text-blue-700" />{t("language")}
          </legend>
          <p className="text-sm leading-7 text-slate-600">{t(user && mockPreference ? "account" : "local")}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {(["fa", "en"] as const).map(value => (
              <label key={value} className="flex min-h-20 cursor-pointer items-center gap-3 rounded-xl border-2 border-slate-200 px-4 has-checked:border-blue-600 has-checked:bg-blue-50">
                <input type="radio" name="language" value={value} checked={choice === value}
                  onChange={() => { setFailed(false); choose(value); }} className="size-5 accent-blue-700" />
                <span>
                  <bdi lang={value} className="font-bold">{t(value)}</bdi>
                  <span className="block text-sm text-slate-600">{t(value === "fa" ? "rtl" : "ltr")}</span>
                </span>
                {choice === value && <Check aria-hidden className="ms-auto size-5 text-blue-700" />}
              </label>
            ))}
          </div>
          {failed && <Feedback kind="error" message={t("failed")} />}
          <button disabled={choice === locale || busy} className="min-h-12 w-full rounded-xl bg-[#2859C5] px-5 py-3 font-bold text-white disabled:bg-slate-600 sm:w-auto">
            {t(busy ? "saving" : "save")}
          </button>
        </fieldset>
      </form>
    </section>
  );
}
