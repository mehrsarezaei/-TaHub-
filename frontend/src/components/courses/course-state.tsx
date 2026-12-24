"use client";
import { useWorkspaceActions } from "@/components/ui/workspace-actions";
import { Feedback, feedbackAction } from "@/components/ui/feedback";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { apiRequest } from "@/lib/api/client";
import { csrf } from "@/lib/auth/session";
import { courseError, courseRead, type Page } from "@/lib/api/courses";
type ReadResult<T> = { data?: T; error?: string };

export function useRead<T>(path: string, revision = 0): ReadResult<T> & { retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const key = path + "#" + revision + ":" + attempt;
  const [state, setState] = useState<ReadResult<T> & { key: string }>();
  useEffect(() => {
    const controller = new AbortController();
    courseRead<T>(path, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ key, data });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setState({ key, error: courseError(error) });
      });
    return () => controller.abort();
  }, [key, path]);
  return { ...(state?.key === key ? state : {}), retry: () => setAttempt(n => n + 1) };
}

export function Notice({ error, retry }: { error?: string; retry?: () => void }) {
  const l = useTranslations("LiveCourses");
  const t = useTranslations("Feedback");
  if (!error) return <Feedback kind="loading" message={l("loading")} />;
  return (
    <Feedback kind="error" message={l(error)}>
      {error === "expired" ? (
        <Link href="/login" className={feedbackAction}>{l("login")}</Link>
      ) : error === "missing" || error === "denied" ? (
        <Link href="/dashboard" className={feedbackAction}>{t("home")}</Link>
      ) : retry ? (
        <button type="button" className={feedbackAction} onClick={retry}>{t("retry")}</button>
      ) : null}
    </Feedback>
  );
}

export function Pager({
  data,
  page,
  setPage,
}: {
  data: Page<unknown>;
  page: number;
  setPage: (page: number) => void;
}) {
  const l = useTranslations("LiveCourses");
  if (!data.next && !data.previous) return null;
  return (
    <div className="flex items-center justify-between gap-3">
      <button
        type="button"
        disabled={!data.previous}
        onClick={() => setPage(page - 1)}
        className="rounded-xl border bg-white px-4 py-2 disabled:opacity-40"
      >
        {l("previous")}
      </button>
      <p>{l("page", { page })}</p>
      <button
        type="button"
        disabled={!data.next}
        onClick={() => setPage(page + 1)}
        className="rounded-xl border bg-white px-4 py-2 disabled:opacity-40"
      >
        {l("next")}
      </button>
    </div>
  );
}

export const small =
  "rounded-xl bg-blue-50 px-4 py-3 text-sm font-bold text-blue-900 hover:bg-blue-100 disabled:opacity-50";
export function useMutation(success: string | boolean = true) {
  const { ask, notify } = useWorkspaceActions();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [revision, update] = useState(0);
  async function write<T>(
    path: string,
    body: unknown = {},
    method: "POST" | "PATCH" | "DELETE" = "POST",
  ) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const value = await apiRequest<T>(path, {
        method,
        body: method === "DELETE" ? undefined : body,
        sameOrigin: true,
        csrfToken: await csrf(),
      });
      if (method !== "DELETE" && value === undefined) throw Error();
      update((n) => n + 1);
      if (success) notify(typeof success === "string" ? success : undefined);
      return { value };
    } catch (e) {
      setError(courseError(e));
    } finally {
      setBusy(false);
    }
  }
  return { ask, busy, error, revision, write, refresh: () => update((n) => n + 1) };
}
