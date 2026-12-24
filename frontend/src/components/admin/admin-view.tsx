"use client";
import { useSearchParams } from "next/navigation";
import { courseField } from "@/components/courses/course-ui";
import { useWorkspaceActions } from "@/components/ui/workspace-actions";
import { Feedback } from "@/components/ui/feedback";
import { useEffect, useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Copy,
  Megaphone,
  Users,
  CalendarDays,
  GraduationCap,
  BookOpen,
  Hash,
  MailPlus,
} from "lucide-react";
import { useSessionUser } from "@/components/auth/session-gate";
import { apiRequest, ApiError } from "@/lib/api/client";
import { csrf } from "@/lib/auth/session";

import Accounts from "./accounts";
import { BulletinManager } from "@/components/bulletins";

const demoAccounts = process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_DEMO_AUTH === "1";
const sections = {
  accounts: Users,
  bulletins: Megaphone,
  terms: CalendarDays,
  majors: GraduationCap,
  courses: BookOpen,
  "student-number-settings": Hash,
  "invite-codes": MailPlus,
};
type Section = keyof typeof sections;
type Row = {
  id: number;
  name?: string;
  code?: string;
  is_active?: boolean;
  masked_code?: string;
  status?: string;
  for_name?: string;
  expires_at?: string;
};
type Settings = { digits: number; min_year: number; max_year: number };
type List = { results: Row[]; next?: string | null };
const field = courseField + " mt-2 block";
const button =
  "min-h-11 rounded-xl px-4 py-2.5 font-medium text-blue-800 bg-blue-50 hover:bg-blue-100 disabled:opacity-50";
const panel = "min-w-0 rounded-2xl border border-[#CBD7E3] bg-white p-4 shadow-sm sm:p-6";
const states = ["active", "used", "expired", "revoked"];
function reason(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 409) return "conflict";
    if (error.status === 400) return "invalid";
    if (error.status === 403 && error.code !== "CSRF_FAILED")
      return "forbidden";
  }
  return "failed";
}
export default function AdminPage() {
  const t = useTranslations("Admin");
  const params = useSearchParams();
  const requested = params.get("section");
  const section = (Object.keys(sections) as Section[]).find(key =>
    key === requested && (demoAccounts || !["accounts", "bulletins"].includes(key))
  ) ?? "terms";
  function select(key: Section) {
    if (key !== section) window.history.pushState(null, "", "/admin?section=" + key);
  }
  const user = useSessionUser();
  if (user?.role !== "admin") return <Feedback kind="error" message={t("forbidden")} />;
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <h1 className="border-s-4 border-orange-400 ps-3 text-2xl font-bold">
        {t("title")}
      </h1>
      <nav aria-label={t("title")} className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {(Object.keys(sections) as Section[]).filter(key => demoAccounts || !["accounts", "bulletins"].includes(key)).map((key) => {
          const Icon = sections[key];
          return (
            <button
              key={key}
              aria-pressed={section === key}
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#CBD7E3] bg-white px-2 py-2 last:odd:col-span-2 sm:px-4 text-sm aria-pressed:bg-[#24384D] aria-pressed:text-white"
              onClick={() => select(key)}
            >
              <Icon size={18} aria-hidden />
              {t(key)}
            </button>
          );
        })}
      </nav>
      {demoAccounts && section === "bulletins" ? <BulletinManager /> : demoAccounts && section === "accounts" ? <Accounts self={user.id} /> : <Manager key={section} section={section} />}
    </div>
  );
}
function CopyInvitation({code}: {code: string}) {
  const t = useTranslations("Admin");
  const [result, setResult] = useState<"copied" | "copyFailed">();
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setResult("copied");
    } catch {
      setResult("copyFailed");
    }
  }
  return <>
    <button type="button" className={button+" inline-flex items-center gap-2 me-2"} onClick={copy}>
      <Copy size={16} aria-hidden />{t("copy")}
    </button>
    {result && <span className="me-2" role="status">{t(result)}</span>}
  </>;
}
function Manager({ section }: { section: Section }) {
  const { ask, notify } = useWorkspaceActions();
  const t = useTranslations("Admin");
  const locale = useLocale();
  const terms = section === "terms",
    invite = section === "invite-codes",
    settings = section === "student-number-settings",
    course = section === "courses";
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("");
  const [revision, refresh] = useState(0);
  const [data, setData] = useState<List | Settings>();
  const [edit, setEdit] = useState<Row>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [issued, setIssued] = useState<Row>();
  const base = "admin/" + section + "/";
  const path =
    (settings || invite ? base : section + "/") +
    (terms || settings
      ? ""
      : "?page=" + page + (filter ? "&status=" + filter : ""));
  useEffect(() => {
    const controller = new AbortController();
    apiRequest<List | Settings>(path, {
      sameOrigin: true,
      signal: controller.signal,
    })
      .then((result) => {
        if (
          !result ||
          (settings
            ? !("digits" in result)
            : !("results" in result && Array.isArray(result.results)))
        )
          throw Error();
        if (!controller.signal.aborted) setData(result);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(reason(e));
      });
    return () => controller.abort();
  }, [path, revision, settings]);
  function reload(n: number) {
    setError("");
    setData(undefined);
    setEdit(undefined);
    setPage(n);
    refresh((v) => v + 1);
  }
  async function write(suffix: string, body: object, patch = false) {
    if (busy) return;
    setBusy(true);
    setError("");
    setIssued(undefined);
    try {
      const result = await apiRequest<Row | Settings>(base + suffix, {
        method: patch ? "PATCH" : "POST",
        sameOrigin: true,
        body,
        csrfToken: await csrf(),
      });
      if (!result) throw Error();
      if (invite && !suffix) {
        if (!("code" in result) || !result.code) throw Error();
        setIssued(result);
        setFilter("");
      }
      notify(t("saved"));
      reload(patch ? page : 1);
    } catch (e) {
      setError(reason(e));
    } finally {
      setBusy(false);
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "").trim();
    if (settings) {
      const digits = Number(value("digits")),
        min_year = Number(value("min_year")),
        max_year = Number(value("max_year"));
      if (min_year > max_year) {
        setError("invalid");
        return;
      }
      return void write("", { digits, min_year, max_year }, true);
    }
    if (terms) {
      const start_as_current = form.has("current");
      if (start_as_current && !(await ask(t("activate"), value("code") + "\n" + t("confirm")))) return;
      return void write("", { code: value("code"), start_as_current });
    }
    if (invite) return void write("", { for_name: value("for_name") });
    if (!value("name") || (course && !value("code"))) {
      setError("invalid");
      return;
    }
    void write(
      edit ? edit.id + "/" : "",
      {
        name: value("name"),
        ...(course ? { code: value("code").toUpperCase() } : {}),
      },
      !!edit,
    );
  }
  return (
    <section className="space-y-4 text-sm">
      {issued && (
        <aside
          role="status"
          className="space-y-3 rounded-xl bg-amber-50 p-4 text-amber-950"
        >
          <p>{t("once")}</p>
          <code
            dir="ltr"
            className="block select-all text-center text-xl tracking-widest"
          >
            {issued.code}
          </code>
          {issued.code && <CopyInvitation key={issued.code} code={issued.code} />}
          <button className={button} onClick={() => setIssued(undefined)}>
            {t("dismiss")}
          </button>
        </aside>
      )}
      {error && (
        <Feedback kind="error" message={t(error)}>
          {!data && (
            <button className="underline" onClick={() => reload(1)}>
              {t("retry")}
            </button>
          )}
        </Feedback>
      )}
      {!data && !error && <Feedback kind="loading" message={t("loading")} />}
      {data && (
        <div
          className={
            settings
              ? "max-w-lg"
              : "grid items-start gap-5 lg:grid-cols-[minmax(16rem,1fr)_2fr]"
          }
        >
          <form className={panel} key={edit?.id ?? "new"} onSubmit={submit}>
            <fieldset disabled={busy} className="min-w-0 space-y-4">
              <legend className="text-lg font-bold">
                {edit ? t("edit") + " · " : ""}
                {t(section)}
              </legend>
              {"digits" in data ? (
                <>
                  <p>{t("range")}</p>
                  {(["digits", "min_year", "max_year"] as const).map((key) => (
                    <label key={key} className="block">
                      {t(key)}
                      <input
                        name={key}
                        type="number"
                        dir="ltr"
                        min={key === "digits" ? 4 : 0}
                        max={key === "digits" ? 20 : 999}
                        required
                        defaultValue={data[key]}
                        className={field}
                      />
                    </label>
                  ))}
                </>
              ) : (
                <>
                  {(terms || course) && (
                    <label className="block">
                      {t(terms ? "termCode" : "code")}
                      <input
                        className={field}
                        dir="ltr"
                        name="code"
                        required
                        pattern={terms ? "[2-9][0-9]{3}" : undefined}
                        defaultValue={edit?.code}
                      />
                    </label>
                  )}
                  {terms ? (
                    <label className="flex min-h-11 cursor-pointer items-center gap-2">
                      <input className="size-5" type="checkbox" name="current" />
                      {t("current")}
                    </label>
                  ) : (
                    <label className="block">
                      {t(invite ? "for_name" : "name")}
                      <input
                        className={field}
                        name={invite ? "for_name" : "name"}
                        maxLength={invite ? 100 : undefined}
                        required={!invite}
                        defaultValue={edit?.name}
                      />
                    </label>
                  )}
                </>
              )}
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="grow rounded-xl bg-[#2859C5] px-4 py-3 font-bold text-white disabled:opacity-50"
                >
                  {t(settings || edit ? "save" : invite ? "issue" : "create")}
                </button>
                {edit && (
                  <button
                    className={button}
                    type="button"
                    onClick={() => setEdit(undefined)}
                  >
                    {t("cancel")}
                  </button>
                )}
              </div>
            </fieldset>
          </form>
          {"results" in data && (
            <div className={panel}>
              {invite && (
                <select
                  disabled={busy}
                  aria-label={t("all")}
                  className={field}
                  value={filter}
                  onChange={(e) => {
                    setFilter(e.target.value);
                    reload(1);
                  }}
                >
                  <option value="">{t("all")}</option>
                  {states.map((s) => (
                    <option key={s} value={s}>
                      {t(s)}
                    </option>
                  ))}
                </select>
              )}
              {!data.results.length && (
                <Feedback kind="empty" message={t("empty")} />
              )}
              <ul className="divide-y divide-slate-100">
                {data.results.map((row) => (
                  <li
                    key={row.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0 break-words">
                      <bdi className="font-bold">
                        {row.name || row.for_name}
                      </bdi>{" "}
                      <bdi dir="ltr" className="font-mono">
                        {invite
                          ? "#" + row.id + " · " + row.masked_code
                          : row.code}
                      </bdi>
                      {invite && (
                        <p className="mt-1 text-slate-600">
                          {states.includes(row.status ?? "") && t(row.status!)}{" "}
                          · {t("expires")}{" "}
                          {row.expires_at &&
                            new Date(row.expires_at).toLocaleDateString(locale)}
                        </p>
                      )}
                    </div>
                    {terms && row.is_active ? (
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-800">
                        {t("current")}
                      </span>
                    ) : (
                      (!invite || row.status === "active") && (
                        <button
                          className={button}
                          disabled={busy}
                          onClick={async () => {
                            if (!invite && !terms) {
                              setEdit(row);
                              setError("");
                              document
                                .querySelector("main form")
                                ?.scrollIntoView({ block: "nearest" });
                              return;
                            }
                            if (await ask(t(invite ? "revoke" : "activate"), (row.masked_code || row.code || "") + "\n" + t(invite ? "sure" : "confirm")))
                              void write(
                                row.id + (invite ? "/revoke/" : "/activate/"),
                                {},
                              );
                          }}
                        >
                          {t(terms ? "activate" : invite ? "revoke" : "edit")}
                        </button>
                      )
                    )}
                  </li>
                ))}
              </ul>
              {(page > 1 || data.next) && (
                <div className="mt-4 flex items-center justify-between">
                  <button
                    className={button}
                    disabled={busy || page === 1}
                    onClick={() => reload(page - 1)}
                  >
                    {t("previous")}
                  </button>
                  {page}
                  <button
                    className={button}
                    disabled={busy || !data.next}
                    onClick={() => reload(page + 1)}
                  >
                    {t("next")}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
