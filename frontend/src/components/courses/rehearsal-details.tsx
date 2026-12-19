"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { BookOpen, KeyRound, Users } from "lucide-react";
import { apiRequest } from "@/lib/api/client";
import { useOfferings } from "./rehearsal";
import CourseHero from "./course-hero";
import { CoursePanel, courseAction } from "./course-ui";
import JoinForm from "./join-form";

type Member = { id: number; full_name: string };

export default function RehearsalDetails({ id }: { id: string }) {
  const t = useTranslations("Courses");
  const r = useTranslations("Rehearsal");
  const { items, failed } = useOfferings();
  const [members, setMembers] = useState<Member[]>();
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const item = items?.find(row => row.id === id);

  async function loadMembers() {
    setBusy(true);
    setError(false);
    try {
      const result = await apiRequest<{ results: Member[] }>("offerings/" + id + "/members/", { sameOrigin: true });
      if (!result) throw new Error("Missing response");
      setMembers(result.results);
    } catch {
      setMembers(undefined);
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  if (!item) return <p role="status">{r(failed ? "failure" : items ? "missing" : "loading")}</p>;
  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <CourseHero title={t(item.course.title)} demo={r("demo")} icon={BookOpen}
        back={{ href: "/courses", label: t("backToCourses") }}>
        <p><bdi dir="ltr">{item.course.code}</bdi> · <bdi>{item.professor}</bdi> · <bdi dir="ltr">{item.term}</bdi></p>
      </CourseHero>
      {item.owner ? (
        <CoursePanel title={r("members")} icon={Users}>
          <button type="button" className={courseAction} disabled={busy} onClick={loadMembers}>{r("refresh")}</button>
          {error && <p role="alert">{r("failure")}</p>}
          {members && (members.length ? (
            <ul>{members.map(member => <li className="border-b py-2" key={member.id}><bdi>{member.full_name}</bdi></li>)}</ul>
          ) : <p role="status">{r("empty")}</p>)}
        </CoursePanel>
      ) : (
        <CoursePanel title={t("join")} icon={KeyRound}>
          {item.joined ? <Link className={courseAction} href="/my-courses">{r("joined")}</Link> : <JoinForm offeringId={id} />}
        </CoursePanel>
      )}
    </section>
  );
}
