"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { apiRequest } from "@/lib/api/client";
import { csrf } from "@/lib/auth/session";
import { courseError, courseRead, type Page } from "@/lib/api/courses";
type ReadResult<T> = { data?: T; error?: string };

export function useRead<T>(path: string, revision = 0): ReadResult<T> {
  const key = path + "#" + revision;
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
  return state?.key === key ? state : {};
}

export function Notice({ error }: { error?: string }) {
  const l = useTranslations("LiveCourses");
  return error ? (
    <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">
      {l(error)}
      {error === "expired" && (
        <Link href="/login" className="ms-2 underline">
          {l("login")}
        </Link>
      )}
      <button
        type="button"
        className="ms-3 underline"
        onClick={() => window.location.reload()}
      >
        {l("retry")}
      </button>
    </div>
  ) : (
    <p role="status">{l("loading")}</p>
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
export function useMutation() {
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
      return { value };
    } catch (e) {
      setError(courseError(e));
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, revision, write, refresh: () => update((n) => n + 1) };
}
