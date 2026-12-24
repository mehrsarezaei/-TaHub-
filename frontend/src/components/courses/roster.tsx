"use client";
import { Feedback } from "@/components/ui/feedback";
import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Users } from "lucide-react";
import { normalizeDigits } from "@/lib/auth/validation";
import { pagePath, type Page, type Member } from "@/lib/api/courses";
import { CoursePanel, courseField, courseAction } from "./course-ui";
import { Notice, Pager, small, useMutation, useRead } from "./course-state";

type Student = Member & {
  enrollment_source: "join_code" | "class_list" | "manual";
  status: "active" | "removed" | "dropped";
};
const groups = [
  "enrolled",
  "already",
  "pending",
  "rejected",
  "invalid",
] as const;
type Report = Record<(typeof groups)[number], string[]>;
export function Roster({ id, writable }: { id: number; writable: boolean }) {
  const t = useTranslations("Classroom");
  const [raw, setRaw] = useState("");
  const [report, setReport] = useState<Report>();
  const [page, setPage] = useState(1);
  const [pendingPage, setPendingPage] = useState(1);
  const { ask, write, busy, error, revision, refresh } = useMutation();
  const base = "offerings/" + id + "/";
  const rows = useRead<Page<Student>>(
    pagePath(base + "members/", page),
    revision,
  );
  const pending = useRead<Page<{ student_number: string }>>(
    pagePath(base + "class-list/pending/", pendingPage),
    revision,
  );
  const numbers = normalizeDigits(raw)
    .split(/[\s,،]+/)
    .filter(Boolean);
  async function processList(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!numbers.length || numbers.length > 500) return;
    setReport(undefined);
    const result = await write<Report>(base + "class-list/", {
      student_numbers: numbers,
    });
    if (result?.value) {
      setReport(result.value);
      setRaw("");
      setPage(1);
      setPendingPage(1);
    }
  }
  return (
    <CoursePanel
      id="members" title={t("members")}
      icon={Users}
      meta={
        <button
          className={small}
          disabled={busy}
          onClick={() => {
            setPendingPage(1);
            refresh();
          }}
        >
          {t("refresh")}
        </button>
      }
    >
      {writable && (
        <form className="space-y-3" onSubmit={processList}>
          <label className="block font-bold">
            {t("numbers")}
            <textarea
              className={courseField + " mt-2 py-3 font-mono"}
              dir="ltr"
              rows={4}
              disabled={busy}
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              aria-invalid={numbers.length > 500}
              aria-describedby="roster-help"
            />
          </label>
          <div
            id="roster-help"
            className="flex flex-wrap justify-between gap-2 text-sm"
          >
            <span>{t("hint")}</span>
            <bdi
              className={numbers.length > 500 ? "text-red-700" : ""}
              dir="ltr"
            >
              {numbers.length} / 500
            </bdi>
          </div>
          <button
            className={courseAction + " disabled:opacity-50"}
            disabled={busy || !numbers.length || numbers.length > 500}
          >
            {t("submit")}
          </button>
        </form>
      )}
      {error && <Notice error={error} />}
      {report && (
        <div role="status" className="grid gap-2 sm:grid-cols-2">
          {groups.map((key) => (
            <details key={key} className="rounded-xl bg-slate-50 p-3">
              <summary className="cursor-pointer">
                {t(key)} · {report[key].length}
              </summary>
              <p dir="ltr" className="break-all font-mono text-sm">
                {report[key].join(", ")}
              </p>
            </details>
          ))}
        </div>
      )}
      {!pending.data ? (
        <Notice error={pending.error} retry={pending.retry} />
      ) : (
        <details>
          <summary className="cursor-pointer font-bold">
            {t("pending")} · {pending.data.count}
          </summary>
          <ul className="my-3 flex flex-wrap gap-3">
            {pending.data.results.map((row) => (
              <li key={row.student_number} dir="ltr">
                {row.student_number}
              </li>
            ))}
          </ul>
          {pending.data.count > 20 && (
            <Pager
              data={pending.data}
              page={pendingPage}
              setPage={setPendingPage}
            />
          )}
        </details>
      )}
      {!rows.data ? (
        <Notice error={rows.error} retry={rows.retry} />
      ) : (
        <>
          {!rows.data.count && <Feedback kind="empty" message={t("empty")} />}
          <ul className="divide-y divide-slate-200">
            {rows.data.results.map((row) => {
              const remove = row.status === "active";
              return (
                <li
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                >
                  <div>
                    <bdi className="font-bold">{row.full_name}</bdi>
                    <p dir="ltr" className="font-mono text-sm">
                      {row.student_number}
                    </p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-2 text-xs">
                    {t(row.enrollment_source)}
                  </span>
                  <span>{t(row.status)}</span>
                  {writable && row.status !== "dropped" && (
                    <button
                      disabled={busy}
                      className={small}
                      onClick={async () => {
                        if (await ask(t(remove ? "remove" : "restore"), row.full_name + "\n" + t("confirm")))
                          void write(
                            "memberships/" +
                              row.id +
                              (remove ? "/remove/" : "/restore/"),
                          );
                      }}
                    >
                      {t(remove ? "remove" : "restore")}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          {(rows.data.previous || rows.data.next) && (
            <Pager data={rows.data} page={page} setPage={setPage} />
          )}
        </>
      )}
    </CoursePanel>
  );
}
