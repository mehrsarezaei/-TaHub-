"use client";
import { Feedback, feedbackAction } from "@/components/ui/feedback";
import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Users, Building, BookOpen } from "lucide-react";
import { useSessionUser } from "./auth/session-gate";
import { mockClassroom, pagePath, type Page } from "@/lib/api/courses";
import {
  Notice,
  Pager,
  small,
  useMutation,
  useRead,
} from "./courses/course-state";
import { CoursePanel, courseField, courseAction } from "./courses/course-ui";
const limits = {
  building: 100,
  room: 50,
  hours: 300,
  email: 150,
  phone: 30,
  telegram: 33,
  website: 300,
  note: 300,
};
type Field = keyof typeof limits;
const keys = Object.keys(limits) as Field[];
type Person = { id: number; full_name: string };
type Details = Person & {
  office: Partial<Record<Field, string>>;
  stale: boolean;
  offerings: { id: number; name: string; term: string }[];
};
export function Directory() {
  const user = useSessionUser();
  const t = useTranslations("Admin");
  return mockClassroom && user ? <List /> : <p>{t("forbidden")}</p>;
}
function List() {
  const t = useTranslations("Community");
  const f = useTranslations("Feedback");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const { data, error, retry } = useRead<Page<Person>>(
    pagePath("professors/", page, query),
  );
  return (
    <div className="mx-auto max-w-3xl">
      <CoursePanel icon={Users} title={t("people")}>
        <input
          type="search"
          className={courseField}
          aria-label={t("search")}
          placeholder={t("search")}
          value={query}
          onChange={(e) => {
            setPage(1);
            setQuery(e.target.value);
          }}
        />
        {!data ? (
          <Notice error={error} retry={retry} />
        ) : (
          <>
            {data.results.map((p) => (
              <Link key={p.id} className={small} href={"/professors/" + p.id}>
                {p.full_name}
              </Link>
            ))}
            {!data.count && (
              <Feedback kind="empty" message={query ? f("faculty") : t("empty")}>
                {query && <button className={feedbackAction} onClick={() => { setQuery(""); setPage(1); }}>{f("clear")}</button>}
              </Feedback>
            )}
            {data.count > 20 && (
              <Pager data={data} page={page} setPage={setPage} />
            )}
          </>
        )}
      </CoursePanel>
    </div>
  );
}
export function Profile({ id }: { id: string }) {
  const user = useSessionUser();
  const t = useTranslations("Admin");
  return mockClassroom && user && /^\d+$/.test(id) ? (
    <Office
      key={id}
      path={"professors/" + id + "/"}
      editable={user.role === "admin" || String(user.id) === id}
    />
  ) : (
    <p>{t("forbidden")}</p>
  );
}
function Office({ path, editable }: { path: string; editable: boolean }) {
  const t = useTranslations("Community");
  const f = useTranslations("Feedback");
  const [edit, setEdit] = useState(false);
  const m = useMutation();
  const { data, error, retry } = useRead<Details>(path, m.revision);
  if (!data) return <Notice error={error} retry={retry} />;
  return (
    <div className="mx-auto max-w-3xl space-y-5 wrap-anywhere">
      <Link className={small} href="/professors">
        {t("people")}
      </Link>
      <CoursePanel
        title={data.full_name}
        icon={Building}
        meta={
          data.stale && (
            <span className="rounded-xl bg-amber-100 p-2 text-amber-900">
              {t("stale")}
            </span>
          )
        }
      >
        {edit ? (
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                await m.write(
                  path,
                  Object.fromEntries(new FormData(e.currentTarget)),
                  "PATCH",
                )
              )
                setEdit(false);
            }}
          >
            {keys.map((k) => (
              <label key={k}>
                {t(k)}
                <input
                  className={courseField}
                  name={k}
                  dir="auto"
                  type={
                    k === "email" ? "email" : k === "website" ? "url" : "text"
                  }
                  pattern={
                    k === "website"
                      ? "https://.+"
                      : k === "telegram"
                        ? "@?[a-zA-Z0-9_]{5,32}"
                        : undefined
                  }
                  maxLength={limits[k]}
                  defaultValue={data.office[k]}
                />
                {k === "hours" && <small>{t("guide")}</small>}
              </label>
            ))}
            {m.error && <Notice error={m.error} />}
            <button disabled={m.busy} className={courseAction}>
              {t("save")}
            </button>
            <button
              type="button"
              disabled={m.busy}
              className={small}
              onClick={() => setEdit(false)}
            >
              {t("cancel")}
            </button>
          </form>
        ) : (
          <>
            {keys.map(
              (k) =>
                data.office[k] && (
                  <div key={k}>
                    <strong>{t(k)}</strong> · <bdi>{data.office[k]}</bdi>
                    {k === "hours" && (
                      <p className="text-sm text-slate-600">{t("guide")}</p>
                    )}
                  </div>
                ),
            )}
            {!Object.values(data.office).some(Boolean) && <Feedback kind="empty" message={f("office")} />}
            {editable && (
              <button className={small} onClick={() => setEdit(true)}>
                {t("edit")}
              </button>
            )}
          </>
        )}
      </CoursePanel>
      <CoursePanel title={t("courses")} icon={BookOpen}>
        {data.offerings.map((o) => (
          <Link key={o.id} className={small} href={"/courses/" + o.id}>
            {o.name} · {o.term}
          </Link>
        ))}
        {!data.offerings.length && <Feedback kind="empty" message={f("offerings")} />}
      </CoursePanel>
    </div>
  );
}
