"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { listMajors, type MajorPage } from "@/lib/auth/session";

export default function MajorPicker({ error }: { error?: string }) {
  const t = useTranslations("Session");
  const student = useTranslations("StudentRegistration");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<MajorPage>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  function reset() {
    setFailed(false);
    setData(undefined);
  }

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const result = await listMajors(query, page, controller.signal);
        if (!controller.signal.aborted) setData(result);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, page, attempt]);

  const field = "h-12 w-full rounded-xl border-2 border-[#D8E1E8] bg-white px-3 text-sm focus:border-[#356AE6]";
  const button = "min-h-10 px-2 text-[#305FD0] disabled:opacity-50";
  return (
    <div className="space-y-2 text-sm">
      <label htmlFor="majorId">{student("major")}</label>
      <input type="search" className={field} aria-label={t("search")} placeholder={t("search")}
        value={query} onChange={(e) => { reset(); setPage(1); setQuery(e.target.value); }} />
      <select id="majorId" name="majorId" required className={field} defaultValue=""
        aria-invalid={Boolean(error)} aria-describedby={error ? "major-error" : undefined}>
        <option value="" disabled>{student("majorPlaceholder")}</option>
        {data?.results.map((major) => <option key={major.id} value={major.id}>{major.name}</option>)}
      </select>
      {error && <p id="major-error" role="alert" className="text-red-700">{error}</p>}
      <p role="status">{failed ? t("unavailable") : !data ? t("loading") : !data.results.length ? t("empty") : ""}</p>
      {failed && <button type="button" className={button} onClick={() => { reset(); setAttempt(attempt + 1); }}>{t("retry")}</button>}
      {(page > 1 || data?.next) && (
        <div className="flex items-center justify-between">
          <button type="button" className={button} disabled={page === 1} onClick={() => { reset(); setPage(page - 1); }}>{t("previous")}</button>
          <span>{page}</span>
          <button type="button" className={button} disabled={!data?.next} onClick={() => { reset(); setPage(page + 1); }}>{t("next")}</button>
        </div>
      )}
    </div>
  );
}
