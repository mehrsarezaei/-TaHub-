"use client";

import { useState } from "react";
import { Eye, EyeOff, LockKeyhole, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginPage() {
  const t = useTranslations("Login");
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(t("backendPending"));
  }

  return (
    <div className="rounded-[2rem] border border-[#2858C8] bg-[#356AE6] p-6 text-white shadow-2xl shadow-[#234BAA]/20 sm:p-9">
      <div className="space-y-3">
        <div className="mb-7 flex size-12 items-center justify-center rounded-2xl bg-white/15 text-white lg:hidden">
          <UserRound className="size-6" />
        </div>
        <p className="text-sm font-semibold text-blue-100">{t("eyebrow")}</p>
        <h2 className="text-3xl font-bold tracking-tight text-white">{t("title")}</h2>
        <p className="text-sm leading-7 text-blue-100">{t("description")}</p>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <div className="space-y-2">
          <Label htmlFor="identifier" className="text-sm text-white">{t("identifier")}</Label>
          <div className="relative">
            <UserRound className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-[#9297A1]" />
            <Input
              id="identifier"
              name="identifier"
              type="text"
              dir="auto"
              autoComplete="username"
              placeholder={t("identifierPlaceholder")}
              required
              className="h-12 rounded-xl border-white bg-white pr-10 text-sm text-[#202124] placeholder:text-[#A3A7AF] focus-visible:border-white focus-visible:ring-white/40"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="password" className="text-sm text-white">{t("password")}</Label>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-[#9297A1]" />
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              className="h-12 rounded-xl border-white bg-white px-10 text-sm text-[#202124] focus-visible:border-white focus-visible:ring-white/40"
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? t("hidePassword") : t("showPassword")}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#777D87] transition hover:bg-[#F3F4F6] hover:text-[#356AE6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#356AE6]"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>

        <Button
          type="submit"
          className="h-12 w-full rounded-xl bg-white text-sm font-bold text-[#2858C8] shadow-sm transition hover:bg-blue-50"
        >
          {t("submit")}
        </Button>

        {notice && (
          <p role="status" aria-live="polite" className="rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-sm leading-6 text-white">
            {notice}
          </p>
        )}
      </form>

      <div className="mt-7 space-y-3 border-t border-white/25 pt-6 text-center">
        <p className="text-sm text-blue-100">{t("noAccount")}</p>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-sm font-semibold text-white">
          <Link href="/register/student" className="underline decoration-white/50 underline-offset-4 transition hover:decoration-white">{t("studentRegister")}</Link>
          <span className="text-white/50" aria-hidden="true">|</span>
          <Link href="/register/professor" className="underline decoration-white/50 underline-offset-4 transition hover:decoration-white">{t("professorRegister")}</Link>
        </div>
      </div>
    </div>
  );
}
