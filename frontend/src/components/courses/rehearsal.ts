"use client";

import { useEffect, useState } from "react";
import { apiRequest, ApiError } from "@/lib/api/client";
import { csrf } from "@/lib/auth/session";
import { demoCourses, demoTerm } from "@/lib/mock/courses";

export const rehearsal = process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_DEMO_AUTH === "1";

type Row = { id: string; course_id: string; professor: string; owner: boolean; joined: boolean };

function toOffering(row: Row) {
  const course = demoCourses.find(item => item.id === row.course_id);
  if (!course) throw new Error("Missing sample course");
  return { ...row, course, term: demoTerm, enrollmentOpen: true };
}

export function useOfferings(mine = false) {
  const [items, setItems] = useState<ReturnType<typeof toOffering>[]>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!rehearsal) return;
    const controller = new AbortController();
    const path = mine ? "my/offerings/" : "offerings/";
    apiRequest<{ results: Row[] }>(path, { sameOrigin: true, signal: controller.signal })
      .then(data => {
        if (!data) throw new Error("Missing response");
        if (!controller.signal.aborted) setItems(data.results.map(toOffering));
      })
      .catch(error => {
        if (controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) window.location.replace("/login");
        else setFailed(true);
      });
    return () => controller.abort();
  }, [mine]);
  return { items, failed };
}

export async function postDemo<T>(path: string, body: unknown) {
  if (!rehearsal) throw new Error("Local demo only");
  const result = await apiRequest<T>(path, {
    sameOrigin: true, method: "POST", body, csrfToken: await csrf(),
  });
  if (!result) throw new Error("Missing response");
  return result;
}
