"use client";
import { Feedback } from "@/components/ui/feedback";
import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Megaphone } from "lucide-react";
import { pagePath, type Page } from "@/lib/api/courses";
import { CoursePanel, courseField, courseAction } from "./course-ui";
import { Notice, Pager, small, useMutation, useRead } from "./course-state";

type Post = { id: number; title: string; body: string; created_at: string };
function PostDate({ date }: { date: string }) {
  const locale = useLocale();
  const t = useTranslations("Classroom");
  const [now] = useState(() => Date.now());
  const age = now - Date.parse(date);
  return (
    <div className="flex items-center gap-3 text-xs text-slate-600">
      <time dateTime={date}>{new Date(date).toLocaleString(locale)}</time>
      {age >= 0 && age < 3 * 86400000 && (
        <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-900">
          {t("new")}
        </span>
      )}
    </div>
  );
}
export function Announcements({
  id,
  writable,
}: {
  id: number;
  writable: boolean;
}) {
  const t = useTranslations("Classroom");
  const [page, setPage] = useState(1);
  const [edit, setEdit] = useState<Post>();
  const base = "offerings/" + id + "/announcements/";
  const { ask, write, busy, error, revision, refresh } = useMutation();
  const { data, error: loadError, retry } = useRead<Page<Post>>(
    pagePath(base, page),
    revision,
  );
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fields = new FormData(form);
    const title = String(fields.get("title")).trim(),
      body = String(fields.get("body")).trim();
    if (
      await write(
        edit ? "announcements/" + edit.id + "/" : base,
        { title, body },
        edit ? "PATCH" : "POST",
      )
    ) {
      if (!edit) setPage(1);
      form.reset();
      setEdit(undefined);
    }
  }
  return (
    <CoursePanel
      id="announcements" title={t("announcements")}
      icon={Megaphone}
      meta={
        <button disabled={busy} className={small} onClick={refresh}>
          {t("refresh")}
        </button>
      }
    >
      {writable && (
        <form key={edit?.id ?? 0} onSubmit={submit}>
          <fieldset className="space-y-4" disabled={busy}>
            <label className="block">
              {t("title")}
              <input
                className={courseField}
                name="title"
                required
                maxLength={100}
                defaultValue={edit?.title}
              />
            </label>
            <label className="block">
              {t("body")}
              <textarea
                className={courseField + " py-3"}
                rows={4}
                name="body"
                required
                maxLength={2000}
                defaultValue={edit?.body}
              />
            </label>
            <div className="flex gap-3">
              <button className={courseAction}>{t("save")}</button>
              {edit && (
                <button
                  type="button"
                  className={small}
                  onClick={() => setEdit(undefined)}
                >
                  {t("discard")}
                </button>
              )}
            </div>
          </fieldset>
        </form>
      )}
      {error && <Notice error={error} />}
      {!data ? (
        <Notice error={loadError} retry={retry} />
      ) : (
        <>
          {!data.results.length && <Feedback kind="empty" message={t("empty")} />}
          {data.results.map((row) => (
            <article
              key={row.id}
              className="space-y-3 rounded-2xl bg-slate-50 p-5 [overflow-wrap:anywhere]"
            >
              <PostDate date={row.created_at} />
              <h3 className="text-lg font-bold">{row.title}</h3>
              <p className="whitespace-pre-wrap leading-8">{row.body}</p>
              {writable && (
                <div className="flex gap-2">
                  <button
                    className={small}
                    disabled={busy}
                    onClick={(e) => {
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
                          "announcements/" + row.id + "/",
                          undefined,
                          "DELETE",
                        ))
                      ) {
                        if (edit?.id === row.id) setEdit(undefined);
                        if (page > 1 && data.results.length === 1)
                          setPage(page - 1);
                      }
                    }}
                  >
                    {t("delete")}
                  </button>
                </div>
              )}
            </article>
          ))}
          {(data.next || data.previous) && (
            <Pager page={page} data={data} setPage={setPage} />
          )}
        </>
      )}
    </CoursePanel>
  );
}
