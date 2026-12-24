"use client";
import { Feedback, feedbackAction } from "@/components/ui/feedback";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { normalizeDigits } from "@/lib/auth/validation";
import { type Page } from "@/lib/api/courses";
import {
  useRead,
  useMutation,
  Pager,
  Notice,
  small,
} from "@/components/courses/course-state";

type Account = {
  id: number;
  full_name: string;
  role: "admin" | "student" | "professor";
  username: string | null;
  student_number: string | null;
  released_student_number: string | null;
  is_active: boolean;
  pending: boolean;
};
type Action = "activate" | "deactivate" | "release" | "approve" | "reject";
const field = "w-full min-w-0 rounded-xl border border-slate-300 bg-white p-3";
const filters = ["all", "active", "inactive", "pending", "released"] as const;
export default function Accounts({ self }: { self: number }) {
  const f = useTranslations("Feedback");
  const t = useTranslations("Accounts"),
    role = useTranslations("Session");
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("all"),
    [page, setPage] = useState(1);
  const [confirmation, setConfirmation] = useState<{
    row: Account;
    action: Action;
  }>();
  const [number, setNumber] = useState("");
  const [saved, setSaved] = useState(false);
  const { busy, revision, write, refresh, error } = useMutation();
  const base = "admin/accounts/";
  const params = new URLSearchParams({
    query: normalizeDigits(query.trim()),
    status: filter,
    page: String(page),
  });
  const list = useRead<Page<Account>>(base + "?" + params, revision);
  function reset() {
    setPage(1);
    setSaved(false);
    setConfirmation(undefined);
    setNumber("");
  }
  async function confirm() {
    if (!confirmation || busy) return;
    const { row, action } = confirmation;
    if (action === "release" && number !== row.student_number) return;
    const result = await write(
      base + row.id + "/" + action + "/",
      action === "release" ? { student_number: number } : {},
    );
    if (result) {
      setConfirmation(undefined);
      setNumber("");
      setSaved(true);
      if (page > 1 && list.data?.results.length === 1) setPage(page - 1);
    }
  }
  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{t("title")}</h2>
        <button
          className={small}
          disabled={busy}
          onClick={() => {
            reset();
            refresh();
          }}
        >
          {t("refresh")}
        </button>
      </div>
      <fieldset
        disabled={busy}
        className="grid min-w-0 gap-3 sm:grid-cols-[2fr_1fr]"
      >
        <label>
          {t("search")}
          <input
            type="search"
            className={field}
            value={query}
            onChange={(e) => {
              reset();
              setQuery(e.target.value);
            }}
          />
        </label>
        <label>
          {t("filter")}
          <select
            className={field}
            value={filter}
            onChange={(e) => {
              reset();
              setFilter(e.target.value);
            }}
          >
            {filters.map((key) => (
              <option key={key} value={key}>
                {t(key)}
              </option>
            ))}
          </select>
        </label>
      </fieldset>
      {saved && (
        <p role="status" className="text-emerald-800">
          {t("saved")}
        </p>
      )}
      {!list.data ? (
        <Notice error={list.error} retry={list.retry} />
      ) : (
        <>
          <p className="text-sm text-slate-600">
            {t("count", { count: list.data.count })}
          </p>
          {!list.data.count && (
            <Feedback kind="empty" message={f("accounts")}>
              {(query || filter !== "all") && (
                <button type="button" className={feedbackAction} onClick={() => { reset(); setQuery(""); setFilter("all"); }}>
                  {f("clear")}
                </button>
              )}
            </Feedback>
          )}
          <ul className="divide-y divide-slate-200">
            {list.data.results.map((row) => {
              const released = !!row.released_student_number;
              const actions: Action[] =
                self === row.id || released
                  ? []
                  : row.is_active
                    ? ["deactivate"]
                    : row.pending
                      ? ["approve", "reject"]
                      : ["activate"];
              if (!released && !row.is_active && row.role === "student")
                actions.push("release");
              return (
                <li key={row.id} className="space-y-3 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <bdi className="font-bold">{row.full_name}</bdi> ·{" "}
                      {role(row.role)}
                      <p className="text-sm text-slate-600">
                        {released && t("former") + " "}
                        <bdi dir="ltr">
                          {row.student_number ??
                            row.username ??
                            row.released_student_number}
                        </bdi>{" "}
                        · <bdi dir="ltr">#{row.id}</bdi>
                      </p>
                    </div>
                    <span
                      className={
                        "rounded-full px-3 py-1 text-sm " +
                        (row.is_active
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-amber-50 text-amber-900")
                      }
                    >
                      {t(
                        released
                          ? "released"
                          : row.pending
                            ? "pending"
                            : row.is_active
                              ? "active"
                              : "inactive",
                      )}
                    </span>
                  </div>
                  {confirmation?.row.id === row.id ? (
                    <form
                      className="space-y-3 rounded-xl bg-slate-50 p-4"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void confirm();
                      }}
                    >
                      <p className="font-bold">
                        {t(confirmation.action)} · <bdi>{row.full_name}</bdi>
                      </p>
                      {confirmation.action === "release" ? (
                        <>
                          <p className="text-red-900">{t("warning")}</p>
                          <label className="block">
                            {t("repeat")}
                            <input
                              autoComplete="off"
                              inputMode="numeric"
                              dir="ltr"
                              className={field}
                              required
                              value={number}
                              disabled={busy}
                              onChange={(e) =>
                                setNumber(
                                  normalizeDigits(e.target.value.trim()),
                                )
                              }
                            />
                          </label>
                          {number && number !== row.student_number && (
                            <p role="alert">{t("mismatch")}</p>
                          )}
                        </>
                      ) : (
                        <p>{t(confirmation.action + "Hint")}</p>
                      )}
                      {error && (
                        <p role="alert" className="text-red-800">
                          {t("failed")}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        <button
                          disabled={
                            busy ||
                            (confirmation.action === "release" &&
                              number !== row.student_number)
                          }
                          className="rounded-xl bg-[#24384D] px-5 py-3 text-white disabled:opacity-50"
                        >
                          {t("confirm")}
                        </button>
                        <button
                          type="button"
                          className={small}
                          disabled={busy}
                          onClick={() => setConfirmation(undefined)}
                        >
                          {t("cancel")}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {actions.map((action) => (
                        <button
                          key={action}
                          className={
                            action === "release"
                              ? "rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800"
                              : small
                          }
                          disabled={busy}
                          onClick={() => {
                            setSaved(false);
                            setNumber("");
                            setConfirmation({ row, action });
                          }}
                        >
                          {t(action)}
                        </button>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {(list.data.next || list.data.previous) && (
            <Pager
              data={list.data}
              page={page}
              setPage={(n) => {
                if (!busy) {
                  reset();
                  setPage(n);
                }
              }}
            />
          )}
        </>
      )}
    </section>
  );
}
