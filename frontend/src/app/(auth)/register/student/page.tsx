"use client";

import { liveAuth } from "@/lib/auth/session";
import { useAuthSubmit } from "@/lib/auth/use-auth-submit";
import { useState, type FormEvent } from "react";
import MajorPicker from "@/components/auth/major-picker";
import StudentAuthLink from "@/components/auth/student-auth-link";
import { normalizeDigits } from "@/lib/auth/validation";
import { useTranslations } from "next-intl";
import {
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  LockKeyhole,
  UserRound,
  BookOpen,
  Hash,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function StudentRegisterPage() {
  const sessionText = useTranslations("Session");
  const t = useTranslations("StudentRegistration");
  const shared = useTranslations("Registration");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const { busy, notice, setNotice, submit, busyLabel } = useAuthSubmit();
  const [errors, setErrors] = useState<Partial<Record<"fullName" | "studentNumber" | "majorId" | "password" | "confirmPassword", string>>>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    const form = new FormData(event.currentTarget);
    const next: typeof errors = {};
    const fullName = String(form.get("fullName") || "").trim();
    const studentNumber = normalizeDigits(String(form.get("studentNumber") || "").trim());
    const majorId = String(form.get("majorId") || "");
    const password = String(form.get("password") || "");
    const confirmPassword = String(form.get("confirmPassword") || "");
    if (!fullName) next.fullName = shared("fullNameRequired");
    else if (fullName.length > 100) next.fullName = shared("nameLength");
    if (!studentNumber) next.studentNumber = t("studentNumberRequired");
    else if (!/^[0-9]{4,20}$/.test(studentNumber)) next.studentNumber = t("studentNumberError");
    if (!majorId) next.majorId = t("majorRequired");
    if (!password) next.password = shared("passwordRequired");
    else if (password.length < 8 || password.length > 64) next.password = shared("passwordLength");
    if (!confirmPassword) next.confirmPassword = shared("confirmRequired");
    else if (password !== confirmPassword) next.confirmPassword = shared("passwordMismatch");
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) {
      const field = event.currentTarget.elements.namedItem(first);
      if (field instanceof HTMLElement) field.focus();
      return;
    }
    if (!liveAuth) return setNotice(t("pending"));
    void submit({ endpoint: "students", body: { full_name: fullName, student_number: studentNumber, major_id: Number(majorId), password, password_confirm: confirmPassword } });
  }

  return (
    <div className="relative overflow-hidden rounded-[1.75rem] border-2 border-[#B9C9D8] bg-white p-4 text-[#24384D] shadow-[0_24px_70px_-35px_rgba(36,56,77,0.35)] sm:p-9">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-[#F08B3E] via-[#356AE6] to-[#24384D]" />

      <div className="mb-6 flex size-12 items-center justify-center rounded-2xl bg-[#24384D] text-white shadow-lg">
        <GraduationCap aria-hidden="true" className="size-6" />
      </div>

      <div className="space-y-3">
        <p className="text-xs font-bold text-[#356AE6]">
          {shared("eyebrow")}
        </p>

        <h1 className="text-3xl font-bold tracking-tight">
          {t("title")}
        </h1>

        <span className="block h-1 w-12 rounded-full bg-[#F08B3E]" />

        <p className="text-sm leading-7 text-[#69798A]">
          {t("description")}
        </p>
      </div>

      {process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_DEMO_AUTH === "1" && (
        <p className="mt-4 rounded-xl bg-orange-50 p-3 text-sm text-orange-950">{sessionText("demoOnly")}</p>
      )}
      <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
        <div className="space-y-2">
          <Label htmlFor="fullName">{shared("fullName")}</Label>
          <div className="relative">
            <UserRound aria-hidden="true" className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-[#91A0AE]" />
            <Input
              id="fullName"
              name="fullName"
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? "fullName-error" : undefined}
              aria-required="true"
              type="text"
              autoComplete="name"
              maxLength={100}
              placeholder={shared("fullNamePlaceholder")}
              className="aria-invalid:!border-red-500 h-12 rounded-xl border-2 border-[#D8E1E8] ps-10 focus-visible:border-[#356AE6]"
            />
          </div>
          {errors.fullName && (
            <p id="fullName-error" role="alert" className="text-xs leading-6 text-red-700">{errors.fullName}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="studentNumber">{t("studentNumber")}</Label>
          <div className="relative">
            <Hash aria-hidden="true" className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-[#91A0AE]" />
            <Input
              id="studentNumber"
              name="studentNumber"
              aria-invalid={Boolean(errors.studentNumber)}
              aria-describedby={errors.studentNumber ? "studentNumber-error" : undefined}
              aria-required="true"
              type="text"
              inputMode="numeric"
              onChange={(event) => { event.currentTarget.value = normalizeDigits(event.currentTarget.value); }}
              dir="ltr"
              autoComplete="off"
              placeholder={t("studentNumber")}
              className="aria-invalid:!border-red-500 auth-bidi-input h-12 rounded-xl border-2 border-[#D8E1E8] px-10 text-start focus-visible:border-[#356AE6]"
            />
          </div>
          {errors.studentNumber && (
            <p id="studentNumber-error" role="alert" className="text-xs leading-6 text-red-700">{errors.studentNumber}</p>
          )}
        </div>

        {liveAuth ? <MajorPicker error={errors.majorId} /> : (
        <div className="space-y-2">
          <Label htmlFor="majorId">{t("major")}</Label>
          <div className="relative">
            <BookOpen aria-hidden="true" className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-[#91A0AE]" />
            <select
              id="majorId"
              name="majorId"
              aria-invalid={Boolean(errors.majorId)}
              aria-describedby={errors.majorId ? "majorId-hint majorId-error" : "majorId-hint"}
              aria-required="true"
              defaultValue=""
              className="aria-invalid:!border-red-500 h-12 w-full appearance-none rounded-xl border-2 border-[#D8E1E8] bg-white px-10 text-sm text-[#24384D] outline-none transition focus:border-[#356AE6] focus:ring-4 focus:ring-[#356AE6]/10"
            >
              <option value="" disabled>
                {t("majorPlaceholder")}
              </option>
              {/* گزینه‌های واقعی رشته‌ها در WT-009.03 از API دریافت می‌شوند. */}
              <option value="1">{t("majorSample")}</option>
            </select>
          </div>
          {errors.majorId && (
            <p id="majorId-error" role="alert" className="text-xs leading-6 text-red-700">{errors.majorId}</p>
          )}
          <p id="majorId-hint" className="text-xs text-[#596B7D]">
            {t("majorHint")}
          </p>
        </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="password">{shared("password")}</Label>
          <div className="relative">
            <LockKeyhole aria-hidden="true" className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-[#91A0AE]" />
            <Input
              id="password"
              name="password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : undefined}
              aria-required="true"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              minLength={8}
              maxLength={64}
              placeholder={shared("passwordPlaceholder")}
              className="aria-invalid:!border-red-500 h-12 rounded-xl border-2 border-[#D8E1E8] px-10 focus-visible:border-[#356AE6]"
            />
            <button
              type="button"
              aria-controls="password"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? shared("hidePassword") : shared("showPassword")}
              className="auth-password-toggle absolute end-1.5 top-1/2 -translate-y-1/2 text-[#596B7D] hover:text-[#356AE6]"
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          {errors.password && (
            <p id="password-error" role="alert" className="text-xs leading-6 text-red-700">{errors.password}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword">{shared("confirmPassword")}</Label>
          <div className="relative">
            <LockKeyhole aria-hidden="true" className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-[#91A0AE]" />
            <Input
              id="confirmPassword"
              name="confirmPassword"
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={errors.confirmPassword ? "confirmPassword-error" : undefined}
              aria-required="true"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              minLength={8}
              maxLength={64}
              placeholder={shared("confirmPlaceholder")}
              className="aria-invalid:!border-red-500 h-12 rounded-xl border-2 border-[#D8E1E8] px-10 focus-visible:border-[#356AE6]"
            />
            <button
              type="button"
              aria-controls="confirmPassword"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              aria-label={showConfirmPassword ? shared("hidePassword") : shared("showPassword")}
              className="auth-password-toggle absolute end-1.5 top-1/2 -translate-y-1/2 text-[#596B7D] hover:text-[#356AE6]"
            >
              {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          {errors.confirmPassword && (
            <p id="confirmPassword-error" role="alert" className="text-xs leading-6 text-red-700">{errors.confirmPassword}</p>
          )}
        </div>

        {notice && (
          <p role="status" className="rounded-xl border border-[#D8E7F5] bg-[#F1F6FC] px-4 py-3 text-sm leading-6 text-[#355A7A]">
            {notice}
          </p>
        )}

        <Button
          type="submit"
          disabled={busy}
          className="group h-13 w-full rounded-xl bg-[#24384D] font-bold text-white shadow-lg transition duration-300 hover:-translate-y-0.5 hover:bg-[#304C68]"
        >
          {busy ? busyLabel : t("submit")}
          <ArrowRight aria-hidden="true" className="size-4 transition-transform rtl:-scale-x-100 ltr:group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
        </Button>
      </form>

      <div className="mt-7 border-t border-[#E8EDF2] pt-6 text-center">
        <p className="text-sm text-[#596B7D]">
          {shared("hasAccount")}
        </p>
        <StudentAuthLink
          href="/login"
          className="mt-3 inline-block text-sm font-bold text-[#356AE6] hover:underline"
        >
          {shared("back")}
        </StudentAuthLink>
      </div>
    </div>
  );
}
