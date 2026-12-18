
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  UserRound,
  AtSign,
  GraduationCap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ProfessorRegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    const form = new FormData(event.currentTarget);

    const inviteCode = String(form.get("inviteCode") || "").trim();
    const fullName = String(form.get("fullName") || "").trim();
    const username = String(form.get("username") || "").trim();
    const password = String(form.get("password") || "");
    const confirmPassword = String(form.get("confirmPassword") || "");

    if (!inviteCode || !fullName || !username || !password || !confirmPassword) {
      setError("لطفاً تمام فیلدها را تکمیل کنید.");
      return;
    }

    if (!/^[A-Za-z0-9]{10}$/.test(inviteCode)) {
      setError("کد دعوت باید دقیقاً ۱۰ کاراکتر انگلیسی و عددی باشد.");
      return;
    }

    if (fullName.length > 100) {
      setError("نام و نام خانوادگی نباید بیشتر از ۱۰۰ کاراکتر باشد.");
      return;
    }

    if (
      username.length < 3 ||
      username.length > 50 ||
      !/^(?![0-9]+$)[A-Za-z0-9_.]+$/.test(username)
    ) {
      setError(
        "نام کاربری باید ۳ تا ۵۰ کاراکتر و شامل حروف انگلیسی، عدد، نقطه یا آندرلاین باشد و فقط عدد نباشد."
      );
      return;
    }

    if (password.length < 8 || password.length > 64) {
      setError("رمز عبور باید بین ۸ تا ۶۴ کاراکتر باشد.");
      return;
    }

    if (password !== confirmPassword) {
      setError("رمز عبور و تکرار آن یکسان نیستند.");
      return;
    }

    setNotice(
      "اطلاعات اولیه معتبر است. بررسی کد دعوت و ایجاد حساب در مرحله اتصال API انجام می‌شود."
    );
  }

  return (
    <div className="relative overflow-hidden rounded-[1.75rem] border-2 border-[#B9C9D8] bg-white p-6 text-[#24384D] shadow-[0_24px_70px_-35px_rgba(36,56,77,0.35)] sm:p-9">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-[#F08B3E] via-[#356AE6] to-[#24384D]" />

      <div className="mb-6 flex size-12 items-center justify-center rounded-2xl bg-[#24384D] text-white shadow-lg">
        <GraduationCap className="size-6" />
      </div>

      <div className="space-y-3">
        <p className="text-xs font-bold text-[#356AE6]">
          ایجاد حساب کاربری
        </p>

        <h1 className="text-3xl font-bold tracking-tight">
          ثبت‌نام استاد
        </h1>

        <span className="block h-1 w-12 rounded-full bg-[#F08B3E]" />

        <p className="text-sm leading-7 text-[#69798A]">
          برای ایجاد حساب استاد، اطلاعات خود و کد دعوت معتبر را وارد کنید.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
        <div className="space-y-2">
          <Label htmlFor="inviteCode">کد دعوت استاد</Label>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-[#91A0AE]" />
            <Input
              id="inviteCode"
              name="inviteCode"
              type="text"
              dir="ltr"
              maxLength={10}
              autoComplete="off"
              placeholder="مثلاً AB12CD34EF"
              className="h-12 rounded-xl border-2 border-[#D8E1E8] pr-10 text-left uppercase tracking-widest focus-visible:border-[#356AE6]"
            />
          </div>
          <p className="text-xs leading-6 text-[#91A0AE]">
            کد دعوت ۱۰ کاراکتری را از مدیر سامانه دریافت کنید.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="fullName">نام و نام خانوادگی</Label>
          <div className="relative">
            <UserRound className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-[#91A0AE]" />
            <Input
              id="fullName"
              name="fullName"
              type="text"
              autoComplete="name"
              maxLength={100}
              placeholder="نام کامل خود را وارد کنید"
              className="h-12 rounded-xl border-2 border-[#D8E1E8] pr-10 focus-visible:border-[#356AE6]"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="username">نام کاربری</Label>
          <div className="relative">
            <AtSign className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-[#91A0AE]" />
            <Input
              id="username"
              name="username"
              type="text"
              dir="ltr"
              autoComplete="username"
              minLength={3}
              maxLength={50}
              placeholder="مثلاً reza.mohammadi"
              className="h-12 rounded-xl border-2 border-[#D8E1E8] pr-10 text-left focus-visible:border-[#356AE6]"
            />
          </div>
          <p className="text-xs leading-6 text-[#91A0AE]">
            ۳ تا ۵۰ کاراکتر؛ حروف انگلیسی، عدد، نقطه و آندرلاین.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">رمز عبور</Label>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-[#91A0AE]" />
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              minLength={8}
              maxLength={64}
              placeholder="حداقل ۸ کاراکتر"
              className="h-12 rounded-xl border-2 border-[#D8E1E8] px-10 focus-visible:border-[#356AE6]"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "مخفی کردن رمز" : "نمایش رمز"}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7D8B99] hover:text-[#356AE6]"
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword">تکرار رمز عبور</Label>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-[#91A0AE]" />
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              minLength={8}
              maxLength={64}
              placeholder="رمز عبور را دوباره وارد کنید"
              className="h-12 rounded-xl border-2 border-[#D8E1E8] px-10 focus-visible:border-[#356AE6]"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              aria-label={showConfirmPassword ? "مخفی کردن رمز" : "نمایش رمز"}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7D8B99] hover:text-[#356AE6]"
            >
              {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {notice && (
          <p role="status" className="rounded-xl border border-[#D8E7F5] bg-[#F1F6FC] px-4 py-3 text-sm leading-6 text-[#355A7A]">
            {notice}
          </p>
        )}

        <Button
          type="submit"
          className="group h-13 w-full rounded-xl bg-[#24384D] font-bold text-white shadow-lg transition duration-300 hover:-translate-y-0.5 hover:bg-[#304C68]"
        >
          ایجاد حساب استادی
          <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
        </Button>
      </form>

      <div className="mt-7 border-t border-[#E8EDF2] pt-6 text-center">
        <p className="text-sm text-[#7B8794]">
          قبلاً حساب کاربری ساخته‌اید؟
        </p>
        <Link
          href="/login"
          className="mt-3 inline-block text-sm font-bold text-[#356AE6] hover:underline"
        >
          بازگشت به صفحه ورود
        </Link>
      </div>
    </div>
  );
}
