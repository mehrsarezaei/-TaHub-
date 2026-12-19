"use client";

import { ArrowRight } from "lucide-react";
import { courseAction, courseField } from "./course-ui";
import { useSessionUser } from "@/components/auth/session-gate";
import { useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";

export default function JoinForm() {
  const user = useSessionUser();
  const session = useTranslations("Session");
  const t = useTranslations("Courses");
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  const [pending, setPending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  if (user && user.role !== "student") return <p>{session("studentOnly")}</p>;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const empty = !code.trim();
    setError(empty);
    setPending(!empty);
    if (empty) inputRef.current?.focus();
    else setCode("");
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <p className="leading-7 text-[#52677A]">{t("joinDescription")}</p>
      <div>
        <label htmlFor="join-code" className="mb-2 block font-bold">{t("joinCode")}</label>
        <input ref={inputRef} id="join-code" dir="ltr" type="text" autoComplete="off" autoCapitalize="none" spellCheck={false} required value={code}
          aria-invalid={error} aria-describedby={error ? "join-hint join-error" : "join-hint"}
          onChange={(e) => { setCode(e.target.value); setError(false); setPending(false); }}
          className={`auth-bidi-input ${courseField}`} placeholder={t("joinPlaceholder")} />
        <p id="join-hint" className="mt-2 text-sm text-[#52677A]">{t("joinHint")}</p>
        {error && <p id="join-error" role="alert" className="mt-2 text-sm text-red-700">{t("joinRequired")}</p>}
      </div>
      <button type="submit" className={courseAction}>
        {t("joinSubmit")}
        <ArrowRight aria-hidden="true" className="size-5 rtl:rotate-180" />
      </button>
      {pending && <p role="status" className="rounded-xl bg-blue-50 p-3 text-sm leading-7 text-blue-900">{t("joinPending")}</p>}
    </form>
  );
}
