"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import type { Offering } from "@/lib/api/courses";
import { CoursePanel, courseAction, courseField } from "./course-ui";
import { Notice, small, useMutation } from "./course-state";

export function GuestJoin({ item }: { item: Offering }) {
  const t = useTranslations("Courses");
  const l = useTranslations("LiveCourses");
  const auth = useTranslations("Login");
  const [login, setLogin] = useState(false);
  return (
    <CoursePanel icon={KeyRound} title={t("join")}>
      {!item.enrollment_open ? (
        <p>{t("closedDescription")}</p>
      ) : login ? (
        <div className="flex flex-wrap gap-3">
          <Link className={small} href={"/login?course=" + item.id}>
            {l("login")}
          </Link>
          <Link className={small} href={"/register/student?course=" + item.id}>
            {auth("studentRegister")}
          </Link>
        </div>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            setLogin(true);
          }}
        >
          <label>
            {t("joinCode")}
            <input
              className={courseField}
              dir="ltr"
              required
              autoComplete="off"
              maxLength={6}
              pattern="[A-HJ-KM-NP-Za-hj-km-np-z2-9]{6}"
            />
          </label>
          <button className={courseAction}>{t("joinSubmit")}</button>
        </form>
      )}
    </CoursePanel>
  );
}
export function OfferingControls({
  item,
  manager,
}: {
  item: Offering;
  manager: boolean;
}) {
  const t = useTranslations("Classroom");
  const c = useTranslations("Courses");
  const { ask, write, error, busy } = useMutation();
  const [code, setCode] = useState(item.join_code);
  async function run(action: string) {
    const label = action === "join-code" ? "close" : action === "join-code/rotate" ? "rotate" : action;
    if (!(await ask(t(label), item.course.name + "\n" + t("confirm")))) return;
    const result = await write<{ join_code?: string }>(
      "offerings/" + item.id + "/" + action + "/",
      {},
      action === "join-code" ? "DELETE" : "POST",
    );
    if (!result) return;
    if (action === "leave") window.location.replace("/my-courses");
    else if (action === "cancel" || action === "restore")
      window.location.reload();
    else setCode(result.value?.join_code ?? null);
  }
  return (
    <CoursePanel title={manager ? c("joinCode") : c("join")} icon={KeyRound}>
      {manager && code && (
        <bdi
          dir="ltr"
          className="select-all rounded-xl bg-slate-50 p-4 text-center font-mono text-2xl tracking-widest"
        >
          {code}
        </bdi>
      )}
      {!item.term.is_active ? (
        <p>{t("archived")}</p>
      ) : item.is_cancelled ? (
        <>
          <p>{t("cancelled")}</p>
          {manager && (
            <button
              disabled={busy}
              className={small}
              onClick={() => run("restore")}
            >
              {t("restore")}
            </button>
          )}
        </>
      ) : (
        <fieldset disabled={busy} className="flex flex-wrap gap-3">
          {manager ? (
            <>
              <button className={small} onClick={() => run("join-code/rotate")}>
                {t("rotate")}
              </button>
              {(code !== undefined ? !!code : item.enrollment_open) && (
                <button className={small} onClick={() => run("join-code")}>
                  {t("close")}
                </button>
              )}
              <button
                className="rounded-xl bg-red-50 px-4 py-3 text-red-800"
                onClick={() => run("cancel")}
              >
                {t("cancel")}
              </button>
            </>
          ) : (
            <button className={small} onClick={() => run("leave")}>
              {t("leave")}
            </button>
          )}
        </fieldset>
      )}
      {error && <Notice error={error} />}
    </CoursePanel>
  );
}
