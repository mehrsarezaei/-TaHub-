"use client";
import { Feedback } from "@/components/ui/feedback";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Megaphone } from "lucide-react";
import { useSessionUser } from "./auth/session-gate";
import { mockClassroom } from "@/lib/api/courses";
import { Notice, small, useMutation, useRead } from "./courses/course-state";
import { CoursePanel, courseField, courseAction } from "./courses/course-ui";
type Post = {
  id: number;
  version: number;
  title: string;
  text: string;
  active: boolean;
};
const changed = "tahub:bulletins";
export function Banner() {
  const user = useSessionUser();
  const path = usePathname();
  return mockClassroom && user ? <Feed key={user.id + path} /> : null;
}
function Feed() {
  const t = useTranslations("Community");
  const m = useMutation(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const update = () => setRevision((n) => n + 1);
    window.addEventListener(changed, update);
    window.addEventListener("focus", update);
    return () => {
      window.removeEventListener(changed, update);
      window.removeEventListener("focus", update);
    };
  }, []);
  const { data, error, retry } = useRead<Post[]>("bulletins/", revision + m.revision);
  if (error) return <Notice error={error} retry={retry} />;
  return (
    <>
      {m.error && <Notice error={m.error} />}
      {data?.map((p) => (
        <aside
          key={p.id}
          className="mx-auto mb-4 flex max-w-5xl flex-wrap items-start justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4"
        >
          <div className="min-w-0 flex-1 basis-60 wrap-anywhere">
            <strong>{p.title}</strong>
            <p className="whitespace-pre-wrap">{p.text}</p>
          </div>
          <button
            className={small}
            disabled={m.busy}
            onClick={() =>
              m.write("bulletins/" + p.id + "/dismiss/", { version: p.version })
            }
          >
            {t("dismiss")}
          </button>
        </aside>
      ))}
    </>
  );
}
export function BulletinManager() {
  const f = useTranslations("Feedback");
  const t = useTranslations("Community");
  const m = useMutation();
  const { data, error, retry } = useRead<Post[]>("bulletins/?manage=1", m.revision);
  const [edit, setEdit] = useState<Post>();
  return (
    <CoursePanel title={t("news")} icon={Megaphone}>
      <form
        key={edit?.id || 0}
        className="grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const f = new FormData(form);
          if (
            await m.write(
              edit ? "bulletins/" + edit.id + "/" : "bulletins/",
              {
                title: f.get("title"),
                text: f.get("text"),
                active: f.has("active"),
                redisplay: f.has("redisplay"),
              },
              edit ? "PATCH" : "POST",
            )
          ) {
            form.reset();
            setEdit(undefined);
            window.dispatchEvent(new Event(changed));
          }
        }}
      >
        <label>
          {t("title")}
          <input
            required
            name="title"
            maxLength={100}
            defaultValue={edit?.title}
            className={courseField}
          />
        </label>
        <label>
          {t("text")}
          <textarea
            required
            name="text"
            maxLength={2000}
            rows={4}
            defaultValue={edit?.text}
            className={courseField}
          />
        </label>
        <label>
          <input
            type="checkbox"
            name="active"
            defaultChecked={edit?.active ?? true}
          />{" "}
          {t("active")}
        </label>
        {edit && (
          <label>
            <input type="checkbox" name="redisplay" /> {t("again")}
          </label>
        )}
        {m.error && <Notice error={m.error} />}
        <button disabled={m.busy} className={courseAction}>
          {edit ? t("save") : t("create")}
        </button>
        {edit && (
          <button
            type="button"
            className={small}
            disabled={m.busy}
            onClick={() => setEdit(undefined)}
          >
            {t("cancel")}
          </button>
        )}
      </form>
      {data?.length === 0 && <Feedback kind="empty" message={f("bulletins")} />}
      {!data ? (
        <Notice error={error} retry={retry} />
      ) : (
        data.map((p) => (
          <div
            key={p.id}
            className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 wrap-anywhere"
          >
            <span>
              {p.title} · {t(p.active ? "active" : "inactive")}
            </span>
            <button
              className={small}
              disabled={m.busy}
              onClick={() => {
                setEdit(p);
                document
                  .querySelector<HTMLInputElement>('input[name="title"]')
                  ?.focus();
              }}
            >
              {t("change")}
            </button>
          </div>
        ))
      )}
    </CoursePanel>
  );
}
