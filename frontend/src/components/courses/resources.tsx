"use client";
import { Feedback } from "@/components/ui/feedback";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { LibraryBig, Send, Copy } from "lucide-react";
import type { Offering } from "@/lib/api/courses";
import { CoursePanel, courseField, courseAction } from "./course-ui";
import { Notice, small, useMutation, useRead } from "./course-state";

type Resource = {
  id: number;
  title: string;
  url: string;
  description?: string;
  category?: string;
};
type List<T> = { results: T[] };
type Props = { id: number; writable: boolean };
const resourcePath = (id: number) => "offerings/" + id + "/resources/";
function valid(value: string, group = false) {
  try {
    const u = new URL(value);
    return (
      !u.username &&
      !u.password &&
      (group
        ? u.protocol === "https:" &&
          ["t.me", "telegram.me"].includes(u.hostname) &&
          !u.port &&
          u.pathname.length > 1
        : ["https:", "http:"].includes(u.protocol))
    );
  } catch {
    return false;
  }
}
function Telegram({ id, writable }: Props) {
  const t = useTranslations("Classroom");
  const path = "offerings/" + id + "/telegram-link/";
  const { ask, write, error, busy, revision } = useMutation();
  const { data, error: loadError, retry } = useRead<{ telegram_link: string | null }>(
    path,
    revision,
  );
  const [bad, setBad] = useState(false);
  const url = data?.telegram_link;
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const link = String(
      new FormData(e.currentTarget).get("telegram_link"),
    ).trim();
    if (link && !valid(link, true)) {
      setBad(true);
      return;
    }
    setBad(false);
    await write(path, { telegram_link: link || null }, "PATCH");
  }
  return (
    <CoursePanel id="group" title={t("group")} icon={Send}>
      {!data ? (
        <Notice error={loadError} retry={retry} />
      ) : (
        <>
          {url && valid(url, true) ? (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className={courseAction}
            >
              {t("open")}
            </a>
          ) : (
            <Feedback kind="empty" message={t("empty")} />
          )}
          {writable && (
            <form className="space-y-3" onSubmit={save}>
              <label>
                {t("group")}
                <input
                  type="url"
                  name="telegram_link"
                  dir="ltr"
                  maxLength={200}
                  placeholder="https://t.me/…"
                  className={courseField}
                  defaultValue={url ?? ""}
                  disabled={busy}
                />
              </label>
              <div className="flex flex-wrap gap-3">
                <button className={small} disabled={busy}>
                  {t("save")}
                </button>
                {url && (
                  <button
                    type="button"
                    className={small}
                    disabled={busy}
                    onClick={async () => {
                      if (await ask(t("delete"), url + "\n" + t("confirm"))) {
                        setBad(false);
                        void write(path, { telegram_link: null }, "PATCH");
                      }
                    }}
                  >
                    {t("delete")}
                  </button>
                )}
              </div>
            </form>
          )}
        </>
      )}
      {bad && <p role="alert">{t("bad")}</p>}
      {error && <Notice error={error} />}
    </CoursePanel>
  );
}

export function Resources({ id, writable }: Props) {
  const t = useTranslations("Classroom");
  const [edit, setEdit] = useState<Resource>();
  const [bad, setBad] = useState(false);
  const { ask, write, busy, error, revision } = useMutation();
  const path = resourcePath(id);
  const { data, error: loadError, retry } = useRead<List<Resource>>(path, revision);
  const groups = new Map<string, Resource[]>();
  for (const row of data?.results ?? []) {
    const name = row.category || "";
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name)?.push(row);
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fields = new FormData(form);
    const value = (key: string) => String(fields.get(key) ?? "").trim();
    const url = value("url"),
      title = value("title");
    if (!valid(url) || !title) {
      setBad(true);
      return;
    }
    setBad(false);
    if (
      await write(
        edit ? "resources/" + edit.id + "/" : path,
        {
          title,
          url,
          description: value("description"),
          category: value("category"),
        },
        edit ? "PATCH" : "POST",
      )
    ) {
      form.reset();
      setEdit(undefined);
    }
  }
  return (
    <>
      <Telegram id={id} writable={writable} />
      <CoursePanel id="resources" title={t("resources")} icon={LibraryBig}>
        {writable && (
          <form key={edit?.id ?? 0} onSubmit={save}>
            <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
              {(["title", "url", "category", "description"] as const).map(
                (key) => (
                  <label key={key}>
                    {t(key)}
                    <input
                      className={courseField}
                      type={key === "url" ? "url" : "text"}
                      dir={key === "url" ? "ltr" : "auto"}
                      name={key}
                      maxLength={
                        {
                          title: 150,
                          url: 500,
                          description: 300,
                          category: 100,
                        }[key]
                      }
                      defaultValue={edit?.[key]}
                      required={key === "title" || key === "url"}
                    />
                  </label>
                ),
              )}
              <button className={courseAction}>{t("save")}</button>
              {edit && (
                <button
                  className={small}
                  type="button"
                  onClick={() => {
                    setEdit(undefined);
                    setBad(false);
                  }}
                >
                  {t("discard")}
                </button>
              )}
            </fieldset>
          </form>
        )}
        {bad && <p role="alert">{t("bad")}</p>}
        {error && <Notice error={error} />}
        {!data ? (
          <Notice error={loadError} retry={retry} />
        ) : !groups.size ? (
          <Feedback kind="empty" message={t("empty")} />
        ) : (
          Array.from(groups, ([key, rows]) => (
            <div key={key} className="space-y-3 [overflow-wrap:anywhere]">
              <h3 className="font-bold">{key || t("other")}</h3>
              {rows.map((row) => (
                <article
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4"
                >
                  <div className="min-w-0">
                    {valid(row.url) ? (
                      <a
                        className="font-bold text-blue-800 underline"
                        href={row.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <bdi>{row.title}</bdi>
                      </a>
                    ) : (
                      <bdi>{row.title}</bdi>
                    )}
                    {row.description && (
                      <p className="mt-2 text-sm leading-7">
                        {row.description}
                      </p>
                    )}
                  </div>
                  {writable && (
                    <div className="flex gap-2">
                      <button
                        className={small}
                        disabled={busy}
                        onClick={(e) => {
                          setBad(false);
                          setEdit(row);
                          e.currentTarget
                            .closest("section")
                            ?.querySelector("form")
                            ?.scrollIntoView({ block: "center" });
                        }}
                      >
                        {t("edit")}
                      </button>
                      <button
                        className={small}
                        disabled={busy}
                        onClick={async () => {
                          if (
                            await ask(t("delete"), row.title + "\n" + t("confirm")) &&
                            (await write(
                              "resources/" + row.id + "/",
                              undefined,
                              "DELETE",
                            )) &&
                            edit?.id === row.id
                          )
                            setEdit(undefined);
                        }}
                      >
                        {t("delete")}
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          ))
        )}
      </CoursePanel>
    </>
  );
}

function CopyResources({ source }: { source: number }) {
  const t = useTranslations("Classroom");
  const c = useTranslations("Courses");
  const { data, error: loadError, retry } = useRead<List<Resource>>(
    resourcePath(source),
  );
  const { write, error, busy } = useMutation();
  const [created, setCreated] = useState<Offering>();
  async function repeat(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const ids = new FormData(e.currentTarget).getAll("resource").map(Number);
    const result = await write<Offering>("offerings/repeat/", {
      source_offering_id: source,
      resource_ids: ids,
    });
    if (result?.value) setCreated(result.value);
  }
  if (created)
    return (
      <Link className={courseAction} href={"/courses/" + created.id}>
        {c("details")} · {created.course.name}
      </Link>
    );
  if (!data) return <Notice error={loadError} retry={retry} />;
  return (
    <form className="space-y-4" onSubmit={repeat}>
      <p>{t("copy")}</p>
      {!data.results.length && <Feedback kind="empty" message={t("empty")} />}
      {data.results.map((r) => (
        <label
          key={r.id}
          className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 [overflow-wrap:anywhere]"
        >
          <input
            type="checkbox"
            className="size-5 shrink-0"
            name="resource"
            value={r.id}
            disabled={busy}
          />
          {r.title} {r.category && " · " + r.category}
        </label>
      ))}
      <button className={courseAction} disabled={busy}>
        {t("repeat")}
      </button>
      {error && <Notice error={error} />}
    </form>
  );
}
export function RepeatOffering() {
  const t = useTranslations("Classroom");
  const [source, setSource] = useState("");
  const { data, error, retry } = useRead<List<Offering>>("offerings/repeatable/");
  if (!data) return <Notice error={error} retry={retry} />;
  if (!data.results.length) return null;
  return (
    <CoursePanel title={t("repeat")} icon={Copy}>
      <label>
        {t("select")}
        <select
          className={courseField}
          value={source}
          onChange={(e) => setSource(e.target.value)}
        >
          <option value="">—</option>
          {data.results.map((r) => (
            <option key={r.id} value={r.id}>
              {r.course.name} · {r.term.code}
            </option>
          ))}
        </select>
      </label>
      {source && <CopyResources key={source} source={Number(source)} />}
    </CoursePanel>
  );
}
