import { apiRequest, ApiError } from "../api/client";

export const liveAuth = process.env.NEXT_PUBLIC_AUTH_MODE === "api";

export type SessionUser = {
  id: number;
  full_name: string;
  preferred_language?: "fa" | "en";
  role: "student" | "professor" | "admin";
};

export type MajorPage = {
  results: { id: number; name: string }[];
  next: string | null;
};

type Registration = { full_name: string; password: string; password_confirm: string };
export type AuthInput =
  | { endpoint: "login"; body: { identifier: string; password: string } }
  | { endpoint: "students"; body: Registration & { student_number: string; major_id: number } }
  | { endpoint: "professors"; body: Registration & { invite_code: string; username: string } };

function invalid(): never {
  throw new ApiError(0, "INVALID_RESPONSE", "Unexpected response");
}

function user(value?: SessionUser) {
  if (!value || !Number.isSafeInteger(value.id) || value.id < 1 ||
      typeof value.full_name !== "string" || !value.full_name.trim() ||
      !["student", "professor", "admin"].includes(value.role)) invalid();
  return value;
}

export async function csrf() {
  const result = await apiRequest<{ csrf_token: string }>("auth/csrf/", { sameOrigin: true });
  if (typeof result?.csrf_token !== "string" || !result.csrf_token.trim()) invalid();
  return result.csrf_token;
}

export async function currentUser(signal?: AbortSignal) {
  return user(await apiRequest<SessionUser>("auth/me/", { sameOrigin: true, signal }));
}

export async function authenticate(input: AuthInput) {
  const account = user(await apiRequest<SessionUser>("auth/" + input.endpoint + "/", {
    sameOrigin: true, method: "POST", body: input.body, csrfToken: await csrf(),
  }));
  // The account may already exist even if the follow-up request fails.
  try {
    await csrf();
    const session = await currentUser();
    if (session.id !== account.id || session.role !== account.role) invalid();
    return session;
  } catch {
    throw new ApiError(0, "SESSION_UNCONFIRMED", "Could not confirm session");
  }
}

export async function logout() {
  await apiRequest("auth/logout/", { sameOrigin: true, method: "POST", csrfToken: await csrf() });
}

export async function listMajors(query: string, page: number, signal?: AbortSignal) {
  const params = new URLSearchParams({ page: String(page), query: query.trim() });
  const result = await apiRequest<MajorPage>("majors/?" + params, { sameOrigin: true, signal });
  if (!result || !Array.isArray(result.results) ||
      !result.results.every((m) => m && Number.isSafeInteger(m.id) && m.id > 0 && typeof m.name === "string") ||
      !(result.next === null || typeof result.next === "string")) invalid();
  return result;
}

export function authMessage(error: unknown) {
  if (!(error instanceof ApiError)) return "unavailable";
  switch (error.code) {
    case "INVALID_CREDENTIALS": return "credentials";
    case "ACCOUNT_INACTIVE": return "inactive";
    case "CSRF_FAILED": return "csrf";
    case "INVALID_INVITE_CODE": return "invite";
    case "INVALID_PASSWORD": return "password";
    case "INVALID_MAJOR": return "major";
    case "INVALID_STUDENT_NUMBER": return "number";
    case "INVALID_USERNAME": return "username";
    case "STUDENT_NUMBER_ALREADY_EXISTS": return "duplicateNumber";
    case "USERNAME_ALREADY_EXISTS": return "duplicateUser";
    case "SESSION_UNCONFIRMED": return "unconfirmed";
    default: return error.status === 400 ? "invalid" : "unavailable";
  }
}
