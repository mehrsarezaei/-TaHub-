"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { BookOpen, KeyRound, Users } from "lucide-react";
import { useSessionUser } from "@/components/auth/session-gate";
import {
  courseRead, courseWrite, courseError, pagePath, findPersonalOffering,
  readJoinCooldown, rememberJoinCooldown,
  type Page, type Offering, type Term, type Course, type Member,
} from "@/lib/api/courses";
import CourseHero from "./course-hero";
import { CoursePanel, courseField, courseAction } from "./course-ui";

type ReadResult<T> = { data?: T; error?: string };

function useRead<T>(path: string, revision = 0): ReadResult<T> {
  const key = path + "#" + revision;
  const [state, setState] = useState<ReadResult<T> & { key: string }>();
  useEffect(() => {
    const controller = new AbortController();
    courseRead<T>(path, controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ key, data });
    }).catch(error => {
      if (!controller.signal.aborted) setState({ key, error: courseError(error) });
    });
    return () => controller.abort();
  }, [key, path]);
  return state?.key === key ? state : {};
}

function Notice({ error }: { error?: string }) {
  const l = useTranslations("LiveCourses");
  return error ? (
    <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">
      {l(error)}
      {error === "expired" && <Link href="/login" className="ms-2 underline">{l("login")}</Link>}
      <button type="button" className="ms-3 underline" onClick={() => window.location.reload()}>{l("retry")}</button>
    </div>
  ) : <p role="status">{l("loading")}</p>;
}

function Pager({ data, page, setPage }: { data: Page<unknown>; page: number; setPage: (page: number) => void }) {
  const l = useTranslations("LiveCourses");
  return <div className="flex items-center justify-between gap-3">
    <button type="button" disabled={!data.previous} onClick={() => setPage(page - 1)} className="rounded-xl border bg-white px-4 py-2 disabled:opacity-40">{l("previous")}</button>
    <p>{l("page", { page })}</p>
    <button type="button" disabled={!data.next} onClick={() => setPage(page + 1)} className="rounded-xl border bg-white px-4 py-2 disabled:opacity-40">{l("next")}</button>
  </div>;
}

function OfferingFacts({ item }: { item: Offering }) {
  const t = useTranslations("Courses");
  return <dl className="flex flex-wrap justify-between gap-4 rounded-2xl bg-[#F5F7FA] p-4 text-sm text-[#24384D]">
    <div><dt>{t("courseCode")}</dt><dd><bdi dir="ltr">{item.course.code}</bdi></dd></div>
    <div><dt>{t("professor")}</dt><dd><bdi>{item.professor.full_name}</bdi></dd></div>
    <div><dt>{t("term")}</dt><dd><bdi dir="ltr">{item.term.code}</bdi></dd></div>
  </dl>;
}

export function LiveCourseList({ mine = false }: { mine?: boolean }) {
  const t = useTranslations("Courses");
  const m = useTranslations("MyCourses");
  const l = useTranslations("LiveCourses");
  const user = useSessionUser();
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const terms = useRead<{ results: Term[] }>("terms/");
  const data = useRead<Page<Offering>>(pagePath(mine ? "my/offerings/" : "offerings/", page, query, term));
  return <>
    <div className="grid gap-4 rounded-2xl border-2 border-[#B9C9D8] bg-white p-5 sm:grid-cols-2">
      <label>{t("search")}<input type="search" dir="auto" className={courseField} value={query} placeholder={t("searchPlaceholder")}
        onChange={event => { setQuery(event.target.value); setPage(1); }} /></label>
      <label>{t("term")}<select className={courseField} value={term} onChange={event => { setTerm(event.target.value); setPage(1); }}>
        <option value="">{m("all")}</option>
        {terms.data?.results.map(row => <option value={row.id} key={row.id}>{row.code}{row.is_active ? " — " + t("currentTerm") : ""}</option>)}
      </select></label>
      {terms.error && <Notice error={terms.error} />}
      {mine && <Link className={courseAction} href={user?.role === "professor" ? "/courses/new" : "/courses"}>{t(user?.role === "professor" ? "create" : "browse")}</Link>}
    </div>
    {!data.data ? <Notice error={data.error} /> : <>
      <p role="status">{t("resultCount", { count: data.data.count })}</p>
      {!data.data.results.length && <p className="rounded-2xl bg-white p-8 text-center">{t("noResults")}</p>}
      <div className="grid gap-5 lg:grid-cols-2">{data.data.results.map(item =>
        <CoursePanel key={item.id} title={item.course.name} icon={BookOpen} meta={<span className="rounded-full bg-[#EEF3F8] px-3 py-1 text-sm">
          {mine ? item.term.is_active ? m(item.owner ? "teaching" : "joined") : m("archived") : t(item.enrollment_open ? "open" : "closed")}
        </span>}>
          <OfferingFacts item={item} />
          {mine && item.owner && item.student_count !== undefined && <p>{l("studentCount", { count: item.student_count })}</p>}
          <Link className={courseAction} href={`/courses/${item.id}`}>{t("details")}</Link>
        </CoursePanel>)}</div>
      <Pager data={data.data} page={page} setPage={setPage} />
    </>}
  </>;
}

export function LiveCreateOffering() {
  const t = useTranslations("Courses");
  const l = useTranslations("LiveCourses");
  const user = useSessionUser();
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<Offering>();
  const courses = useRead<Page<Course>>(pagePath("courses/", page, query));
  const terms = useRead<{ results: Term[] }>("terms/");
  const active = terms.data?.results.find(row => row.is_active);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !active || !courses.data?.results.some(row => String(row.id) === selected)) return;
    setBusy(true); setError("");
    try {
      setCreated(await courseWrite<Offering>("offerings/", { course_id: Number(selected), term_id: active.id }));
    } catch (e) { setError(courseError(e)); }
    finally { setBusy(false); }
  }
  if (user?.role !== "professor") return <p role="alert">{l("denied")}</p>;
  if (created) return <div className="space-y-4">
    <p role="status">{l("created")}</p>
    <p className="rounded-xl bg-blue-50 p-4">{t("joinCode")} <bdi dir="ltr" className="ms-3 select-all font-mono font-bold">{created.join_code}</bdi></p>
    <Link href={`/courses/${created.id}`} className={courseAction}>{t("details")}</Link>
  </div>;
  return <form className="space-y-5" onSubmit={submit}>
    <label className="block">{t("search")}<input type="search" className={courseField} disabled={busy} value={query}
      onChange={event => { setQuery(event.target.value); setPage(1); setSelected(""); }} /></label>
    {!courses.data ? <Notice error={courses.error} /> : <>
      <label className="block">{t("referenceCourse")}<select className={courseField} value={selected} required disabled={busy}
        onChange={event => setSelected(event.target.value)}>
        <option value="">{t("selectCourse")}</option>
        {courses.data.results.map(row => <option key={row.id} value={row.id}>{row.name} — ⁦{row.code}⁩</option>)}
      </select></label>
      <Pager data={courses.data} page={page} setPage={value => { if (!busy) { setSelected(""); setPage(value); } }} />
    </>}
    <div><p>{t("currentTerm")}</p>
      {!terms.data ? <Notice error={terms.error} /> : active ? <p className="rounded-xl bg-[#F5F7FA] p-4"><bdi dir="ltr">{active.code}</bdi></p> : <p role="alert">{l("invalidTerm")}</p>}
    </div>
    <button className={courseAction + " disabled:opacity-50"} disabled={busy || !active || !selected || !courses.data}>{busy ? l("loading") : t("createSubmit")}</button>
    {error && <Notice error={error} />}
  </form>;
}

function Members({ id }: { id: number }) {
  const l = useTranslations("LiveCourses");
  const r = useTranslations("Rehearsal");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const data = useRead<Page<Member>>(pagePath(`offerings/${id}/members/`, page), revision);
  return <CoursePanel title={r("members")} icon={Users}>
    <button className={courseAction} onClick={() => { setPage(1); setRevision(value => value + 1); }}>{r("refresh")}</button>
    {!data.data ? <Notice error={data.error} /> : <>
      {!data.data.results.length && <p>{r("empty")}</p>}
      <ul>{data.data.results.map(row => <li key={row.id} className="flex flex-wrap justify-between gap-3 border-b py-3">
        <bdi>{row.full_name}</bdi><bdi dir="ltr">{row.student_number}</bdi><span>{l(row.status === "active" ? "active" : "inactive")}</span>
      </li>)}</ul>
      <Pager data={data.data} page={page} setPage={setPage} />
    </>}
  </CoursePanel>;
}

function DetailActions({ item }: { item: Offering }) {
  const t = useTranslations("Courses");
  const l = useTranslations("LiveCourses");
  const user = useSessionUser();
  const [personal, setPersonal] = useState<{ item?: Offering; error?: string }>();
  const [joined, setJoined] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const owner = user?.role === "professor" && user.id === item.professor.id;
  const canJoin = user?.role === "student";
  const [cooldown, setCooldown] = useState(() => canJoin && user ? readJoinCooldown(user.id) : 0);
  useEffect(() => {
    if (!cooldown) return;
    const timeout = window.setTimeout(() => {
      setCooldown(0);
      setError(value => value === "rateLimited" ? "" : value);
    }, Math.max(0, cooldown - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [cooldown]);
  useEffect(() => {
    if (!owner && !canJoin) return;
    const controller = new AbortController();
    findPersonalOffering(item, controller.signal).then(row => {
      if (!controller.signal.aborted) setPersonal({ item: row });
    }).catch(e => {
      if (!controller.signal.aborted) setPersonal({ error: courseError(e) });
    });
    return () => controller.abort();
  }, [item, owner, canJoin]);
  async function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !user || !canJoin) return;
    const deadline = readJoinCooldown(user.id);
    if (deadline) { setCooldown(deadline); setError("rateLimited"); return; }
    const normalized = code.trim().toUpperCase();
    if (!/^[A-HJKMNP-Z2-9]{6}$/.test(normalized)) { setError("wrong"); return; }
    setBusy(true); setError("");
    try {
      await courseWrite(`offerings/${item.id}/join/`, { join_code: normalized });
      setJoined(true);
    } catch (e) {
      setError(courseError(e));
      const deadline = rememberJoinCooldown(user.id, e);
      if (deadline) setCooldown(deadline);
    }
    finally { setBusy(false); }
  }
  if (owner || user?.role === "admin") return <>
    {owner && <CoursePanel title={t("joinCode")} icon={KeyRound}>
      {!personal || personal.error ? <Notice error={personal?.error} /> :
        personal.item?.join_code ? <bdi className="select-all rounded-xl bg-[#F5F7FA] p-4 text-center font-mono text-2xl font-bold" dir="ltr">{personal.item.join_code}</bdi> : <p>{l("noCode")}</p>}
    </CoursePanel>}
    <Members id={item.id} />
  </>;
  if (!canJoin) return null;
  if (!personal || personal.error) return <Notice error={personal?.error} />;
  return <CoursePanel title={t("join")} icon={KeyRound}>
    {joined || personal.item?.joined ? <Link className={courseAction} href="/my-courses">{l("joined")}</Link> :
      !item.enrollment_open ? <p>{t("closedDescription")}</p> :
      <form className="space-y-4" onSubmit={join}>
        <p>{t("joinDescription")}</p>
        <label className="block">{t("joinCode")}<input dir="ltr" required className={courseField} value={code} maxLength={6} disabled={busy} autoComplete="off"
          onChange={event => setCode(event.target.value.toUpperCase())} /></label>
        <button className={courseAction + " disabled:opacity-50"} disabled={busy || cooldown > 0}>{busy ? l("loading") : t("joinSubmit")}</button>
        {(cooldown > 0 || error === "rateLimited") ?
          <p role="alert" className="rounded-xl bg-amber-50 p-4 text-amber-900">{l("rateLimited")}</p> :
          error && <Notice error={error} />}
      </form>}
  </CoursePanel>;
}

export function LiveCourseDetails({ id }: { id: string }) {
  const t = useTranslations("Courses");
  const l = useTranslations("LiveCourses");
  const result = useRead<Offering>(`offerings/${id}/public-info/`);
  if (!result.data) return <Notice error={result.error} />;
  const item = result.data;
  return <section className="mx-auto max-w-5xl space-y-6">
    <CourseHero title={item.course.name} demo={l("connected")} icon={BookOpen} back={{ href: "/courses", label: t("backToCourses") }}>
      <OfferingFacts item={item} />
    </CourseHero>
    <DetailActions item={item} />
  </section>;
}
