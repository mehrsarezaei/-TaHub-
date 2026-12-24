"use client";

import { apiRequest } from "@/lib/api/client";
import { csrf, liveAuth } from "@/lib/auth/session";
import { useAuthSubmit } from "@/lib/auth/use-auth-submit";
import { useState } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { normalizeDigits } from "@/lib/auth/validation";
import Link from "next/link";
import StudentAuthLink from "@/components/auth/student-auth-link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginPage() {
  const sessionText = useTranslations("Session");
  const t = useTranslations("Login");
  const [showPassword, setShowPassword] = useState(false);
  const a = useTranslations("Accounts");
  const [requesting, setRequesting] = useState(false);
  const { busy, inactive, notice, setNotice, submit, busyLabel } = useAuthSubmit();
  const [errors, setErrors] = useState<Partial<Record<"identifier" | "password", string>>>({});

  async function requestReview(form: HTMLFormElement) {
    if (busy || requesting || !inactive) return;
    const data = new FormData(form);
    setRequesting(true);
    try {
      await apiRequest("auth/reactivation-requests/", {
        method: "POST", sameOrigin: true, csrfToken: await csrf(),
        body: {
          identifier: normalizeDigits(String(data.get("identifier")).trim()),
          password: data.get("password"),
        },
      });
      form.reset();
      setShowPassword(false);
      setNotice(a("sent"));
    } catch {
      setNotice(a("failed"));
    } finally {
      setRequesting(false);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (requesting) return;
    setNotice("");
    const form = new FormData(event.currentTarget);
    const next: typeof errors = {};
    const identifier = String(form.get("identifier") || "").trim();
    const password = String(form.get("password") || "");
    if (!identifier) next.identifier = t("identifierRequired");
    if (!password) next.password = t("passwordRequired");
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) {
      const field = event.currentTarget.elements.namedItem(first);
      if (field instanceof HTMLElement) field.focus();
      return;
    }
    if (!liveAuth) return setNotice(t("backendPending"));
    void submit({ endpoint: "login", body: { identifier: normalizeDigits(identifier), password } });
  }

  return (
    <div className="relative overflow-hidden rounded-[1.75rem] border-2 border-[#B9C9D8] bg-white ring-1 ring-[#24384D]/5 p-4 text-[#24384D] shadow-[0_24px_70px_-35px_rgba(36,56,77,0.35)] sm:p-9">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-[#F08B3E] via-[#356AE6] to-[#24384D]" />
      <div className="mb-3 sm:mb-7 flex size-12 items-center justify-center rounded-2xl bg-[#24384D] text-white shadow-lg shadow-[#24384D]/20">
        <LockKeyhole aria-hidden="true" className="size-5" />
      </div>

      <div className="space-y-3">
        <p className="text-xs font-bold tracking-wide text-[#356AE6]">{t("eyebrow")}</p>
        <h2 className="text-3xl font-bold tracking-tight text-[#24384D]">{t("title")}</h2>
        <span className="block h-1 w-12 rounded-full bg-[#F08B3E]" />
        <p className="text-sm leading-7 text-[#52677A]">{t("description")}</p>
      </div>

      {process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_DEMO_AUTH === "1" && (
        <p className="mt-4 rounded-xl bg-orange-50 p-3 text-sm text-orange-950">{sessionText("demoOnly")}</p>
      )}
      <form onChange={() => { if (inactive) setNotice(""); }} onSubmit={handleSubmit} className="mt-5 sm:mt-8 space-y-5" noValidate>
        <div className="space-y-2">
          <Label htmlFor="identifier" className="text-sm font-semibold text-[#24384D]">{t("identifier")}</Label>
          <div className="relative">
            <UserRound aria-hidden="true" className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-[#91A0AE]" />
            <Input
              id="identifier"
              name="identifier"
              aria-invalid={Boolean(errors.identifier)}
              aria-describedby={errors.identifier ? "identifier-error" : undefined}
              aria-required="true"
              type="text"
              dir="auto"
              autoComplete="username"
              placeholder={t("identifierPlaceholder")}
              required
              className="aria-invalid:!border-red-500 auth-bidi-input h-13 rounded-xl border-2 border-[#D8E1E8] bg-white px-10 text-sm text-[#24384D] transition-colors focus-visible:border-[#356AE6] focus-visible:ring-4 focus-visible:ring-[#356AE6]/10"
            />
          </div>
          {errors.identifier && (
            <p id="identifier-error" role="alert" className="text-xs leading-6 text-red-700">{errors.identifier}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password" className="text-sm font-semibold text-[#24384D]">{t("password")}</Label>
          <div className="relative">
            <LockKeyhole aria-hidden="true" className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-[#91A0AE]" />
            <Input
              id="password"
              name="password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : undefined}
              aria-required="true"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              className="aria-invalid:!border-red-500 h-13 rounded-xl border-2 border-[#D8E1E8] bg-white px-10 text-sm text-[#24384D] transition-colors focus-visible:border-[#356AE6] focus-visible:ring-4 focus-visible:ring-[#356AE6]/10"
            />
            <button
              type="button"
              aria-controls="password"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? t("hidePassword") : t("showPassword")}
              className="auth-password-toggle absolute end-1.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#596B7D] transition hover:bg-[#EEF3F8] hover:text-[#356AE6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#356AE6]"
            >
              {showPassword ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
            </button>
          </div>
          {errors.password && (
            <p id="password-error" role="alert" className="text-xs leading-6 text-red-700">{errors.password}</p>
          )}
        </div>

        <Button
          type="submit"
          disabled={busy || requesting}
          className="group h-13 w-full rounded-xl bg-[#24384D] text-sm font-bold text-white shadow-lg shadow-[#24384D]/15 transition duration-300 hover:-translate-y-0.5 hover:bg-[#304C68] hover:shadow-xl"
        >
          <span>{busy ? busyLabel : t("submit")}</span>
          <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-300 rtl:-scale-x-100 ltr:group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
        </Button>

        {notice && (
          <p role="status" aria-live="polite" className="rounded-xl border border-[#D8E7F5] bg-[#F1F6FC] px-4 py-3 text-sm leading-6 text-[#355A7A]">
            {notice}
          </p>
        )}
        {inactive && process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_DEMO_AUTH === "1" && (
          <button type="button" disabled={busy || requesting}
            className="min-h-12 w-full rounded-xl bg-blue-50 px-4 font-bold text-blue-900"
            onClick={event => { if (event.currentTarget.form) void requestReview(event.currentTarget.form); }}>
            {a("request")}
          </button>
        )}
      </form>

      <div className="mt-7 space-y-3 border-t border-[#E8EDF2] pt-6 text-center">
        <p className="text-sm text-[#596B7D]">{t("noAccount")}</p>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-sm font-bold text-[#356AE6]">
          <StudentAuthLink href="/register/student" className="transition hover:text-[#24384D] hover:underline underline-offset-4">{t("studentRegister")}</StudentAuthLink>
          <span className="text-[#CBD5DF]" aria-hidden="true">|</span>
          <Link href="/register/professor" className="transition hover:text-[#24384D] hover:underline underline-offset-4">{t("professorRegister")}</Link>
        </div>
      </div>
    </div>
  );
}
