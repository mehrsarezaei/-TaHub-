"use client";

import Link from "next/link";
import { ApiError } from "@/lib/api/client";
import { postDemo } from "./rehearsal";
import { ArrowRight } from "lucide-react";
import { courseAction, courseField } from "./course-ui";
import { useSessionUser } from "@/components/auth/session-gate";
import { useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";

export default function JoinForm({ offeringId }: { offeringId?: string }) {
  const user = useSessionUser();
  const session = useTranslations("Session");
  const t = useTranslations("Courses");
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  const r = useTranslations("Rehearsal");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [pending, setPending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  if (user && user.role !== "student") return <p>{session("studentOnly")}</p>;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setProblem("");
    const empty = !code.trim();
    setError(empty);
    if (offeringId && !empty) {
      setBusy(true);
      try {
        await postDemo("offerings/" + offeringId + "/join/", { join_code: code.trim().toUpperCase() });
        setPending(true);
        setCode("");
      } catch (e) {
        if (e instanceof ApiError && e.status === 409) setPending(true);
        else setProblem(r(e instanceof ApiError && e.code === "INVALID_JOIN_CODE" ? "wrong" : "failure"));
      } finally {
        setBusy(false);
      }
      return;
    }
    setPending(!empty);
    if (empty) inputRef.current?.focus();
    else setCode("");
  }

  if (offeringId && pending) return <Link className={courseAction} href="/my-courses">{r("joined")}</Link>;

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <p className="leading-7 text-[#52677A]">{t("joinDescription")}</p>
      <div>
        <label htmlFor="join-code" className="mb-2 block font-bold">{t("joinCode")}</label>
        <input disabled={busy} ref={inputRef} id="join-code" dir="ltr" type="text" autoComplete="off" autoCapitalize="none" spellCheck={false} required value={code}
          aria-invalid={error} aria-describedby={error ? "join-hint join-error" : "join-hint"}
          onChange={(e) => { setProblem(""); setCode(e.target.value); setError(false); setPending(false); }}
          className={`auth-bidi-input ${courseField}`} placeholder={t("joinPlaceholder")} />
        <p id="join-hint" className="mt-2 text-sm text-[#52677A]">{offeringId ? r("demo") : t("joinHint")}</p>
        {error && <p id="join-error" role="alert" className="mt-2 text-sm text-red-700">{t("joinRequired")}</p>}
      </div>
      <button type="submit" disabled={busy} className={courseAction}>
        {t("joinSubmit")}
        <ArrowRight aria-hidden="true" className="size-5 rtl:rotate-180" />
      </button>
      {problem && <p role="alert" className="text-red-700">{problem}</p>}
      {pending && <p role="status" className="rounded-xl bg-blue-50 p-3 text-sm leading-7 text-blue-900">{t("joinPending")}</p>}
    </form>
  );
}
