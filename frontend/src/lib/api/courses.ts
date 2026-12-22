import { apiRequest, ApiError } from "./client";
import { csrf } from "../auth/session";

export const liveCourses = process.env.NEXT_PUBLIC_AUTH_MODE === "api";
export const mockClassroom = process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_DEMO_AUTH === "1";

export type Term = { id: number; code: string; is_active: boolean };
export type Course = { id: number; code: string; name: string };
export type Offering = {
  id: number;
  course: Course;
  term: Term;
  professor: { id: number; full_name: string };
  enrollment_open: boolean;
  is_cancelled?: boolean;
  owner?: boolean;
  joined?: boolean;
  join_code?: string | null;
  student_count?: number;
};
export type Member = { id: number; full_name: string; student_number: string | null; status: string };
export type Page<T> = { count: number; next: string | null; previous: string | null; results: T[] };

export function pagePath(path: string, page: number, query = "", term = "") {
  const params = new URLSearchParams({ page: String(page) });
  if (query.trim()) params.set("query", query.trim());
  if (term) params.set("term", term);
  return path + "?" + params;
}

export async function courseRead<T>(path: string, signal?: AbortSignal): Promise<T> {
  const result = await apiRequest<T>(path, { sameOrigin: true, signal });
  if (result === undefined) throw new ApiError(0, "INVALID_RESPONSE", "Missing response");
  return result;
}

export async function courseWrite<T>(path: string, body: unknown): Promise<T> {
  const result = await apiRequest<T>(path, {
    sameOrigin: true, method: "POST", body, csrfToken: await csrf(),
  });
  if (result === undefined) throw new ApiError(0, "INVALID_RESPONSE", "Missing response");
  return result;
}

// Never follow arbitrary pagination URLs; generate page numbers locally.
export async function findPersonalOffering(offering: Offering, signal?: AbortSignal, admin = false) {
  for (let page = 1; ; page++) {
    const data = await courseRead<Page<Offering>>(
      pagePath(admin ? "offerings/" : "my/offerings/", page, offering.course.code, String(offering.term.id)), signal);
    const item = data.results.find(row => row.id === offering.id);
    if (item || !data.next) return item;
  }
}

export function courseError(error: unknown) {
  if (!(error instanceof ApiError)) return "failure";
  if (error.status === 401) return "expired";
  if (error.status === 429 || error.code === "RATE_LIMITED") return "rateLimited";
  switch (error.code) {
    case "INVALID_JOIN_CODE": return "wrong";
    case "DUPLICATE_OFFERING": return "duplicate";
    case "ALREADY_JOINED": return "already";
    case "MEMBERSHIP_REMOVED": return "removed";
    case "ENROLLMENT_CLOSED": return "closed";
    case "INVALID_TERM": return "invalidTerm";
    case "INVALID_PROFESSOR": return "invalidProfessor";
    case "INVALID_COURSE": return "invalidCourse";
    default: return error.status === 403 ? "denied" : error.status === 404 ? "missing" : "failure";
  }
}

// The server enforces the limit across all offerings. Retain its waiting period
// for this student when navigating or reloading the current browser tab.
const joinCooldowns = new Map<number, number>();
const cooldownKey = (id: number) => "tahub:join-cooldown:" + id;

export function readJoinCooldown(id: number, now = Date.now()) {
  let saved = 0;
  try { saved = Number(window.sessionStorage.getItem(cooldownKey(id))); } catch { /* storage unavailable */ }
  const deadline = Math.max(joinCooldowns.get(id) ?? 0, Number.isFinite(saved) ? saved : 0);
  return deadline > now ? deadline : 0;
}

export function rememberJoinCooldown(id: number, error: unknown, now = Date.now()) {
  if (!(error instanceof ApiError) || courseError(error) !== "rateLimited") return 0;
  const deadline = Math.max(readJoinCooldown(id, now), now + (error.retryAfterSeconds ?? 60) * 1000);
  joinCooldowns.set(id, deadline);
  try { window.sessionStorage.setItem(cooldownKey(id), String(deadline)); } catch { /* in-memory fallback */ }
  return deadline;
}
