import { createCommunity } from "./community-mock.mjs";
import { createAccounts } from "./accounts-mock.mjs";
import { createCourses } from "./course-mock.mjs";
// Local rehearsal only. No database or production credentials.
import { createServer } from "node:http";
import { randomUUID, scryptSync } from "node:crypto";

import { createCatalog } from "./admin-mock.mjs";

const initialMajors = [
  "مهندسی کامپیوتر", "علوم کامپیوتر", "مهندسی برق", "مهندسی مکانیک",
  "ریاضی", "فیزیک", "شیمی", "مهندسی صنایع", "مهندسی عمران", "معماری",
  "مدیریت", "حسابداری", "زبان انگلیسی", "ادبیات فارسی", "اقتصاد", "حقوق",
  "روان‌شناسی", "جامعه‌شناسی", "زیست‌شناسی", "مهندسی پزشکی", "آمار",
].map((name, i) => ({ id: i + 1, name }));

export function createMockApi() {
  const users = new Map();
  const sessions = new Map();
  const majors = structuredClone(initialMajors);
  const catalog = createCatalog(majors);

  const classroom = createCourses(catalog, users);
  const community = createCommunity(users, catalog, classroom);
  const accounts = createAccounts(users, sessions, classroom);
  function addUser(full_name, identifier, password, major) {
    const id = accounts.size() + 1;
    const user = {
      id, full_name, is_active: true, role: major ? "student" : "professor", preferred_language: "fa",
      student_number: major ? identifier : null, username: major ? null : identifier, major,
    };
    const salt = randomUUID();
    users.set(identifier.toLowerCase(), { user, salt, hash: scryptSync(password, salt, 32) });
    if (major) classroom.registered(user);
    return user;
  }
  addUser("دانشجوی نمونه", "40312345678", "DemoOnly123!", majors[0]);
  addUser("استاد نمونه", "demo.prof", "DemoOnly123!", null);

  addUser("مدیر نمونه", "demo.admin", "DemoOnly123!", null).role = "admin";

  return createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    const send = (status, data) => {
      res.writeHead(status);
      res.end(JSON.stringify(data));
    };
    const fail = (status, code, field = null) => send(status, { code, field, message: code });
    try {
      const url = new URL(req.url, "http://localhost");
      const route = req.method + " " + url.pathname.replace(/\/$/, "");
      const cookies = new Map((req.headers.cookie || "").split(/;\s*/).map(pair => pair.split("=")));
      const sid = cookies.get("tahub_demo");
      const cookie = (key, value) => key + "=" + value + "; Path=/api/v1/; HttpOnly; SameSite=Strict";
      if (route === "GET /api/v1/auth/csrf") {
        const token = randomUUID();
        res.setHeader("Set-Cookie", cookie("tahub_demo_csrf", token));
        return send(200, { csrf_token: token });
      }
      if (route === "GET /api/v1/auth/me") {
        return sessions.has(sid) ? send(200, sessions.get(sid)) : fail(401, "NOT_AUTHENTICATED");
      }
      if (route === "GET /api/v1/majors") {
        const q = url.searchParams.get("query")?.trim() || "";
        const page = Number(url.searchParams.get("page") || 1);
        const found = majors.filter(m => m.name.includes(q));
        if (!Number.isSafeInteger(page) || page < 1 || (page > 1 && (page - 1) * 20 >= found.length)) return fail(404, "NOT_FOUND");
        const link = n => "/api/v1/majors/?" + new URLSearchParams({ query: q, page: String(n) });
        return send(200, { count: found.length, results: found.slice((page - 1) * 20, page * 20),
          next: page * 20 < found.length ? link(page + 1) : null, previous: page > 1 ? link(page - 1) : null });
      }
      const account = sessions.get(sid);
      const shared = /^[/]api[/]v1[/](professors|bulletins)([/]|$)/.test(url.pathname);
      if (shared && req.method === "GET") return community(req.method,url,account,null,send,fail);
      const accountRoute = /^[/]api[/]v1[/]admin[/]accounts(?:[/]|$)/.test(url.pathname);
      if (accountRoute && req.method === "GET") return accounts.handle("GET", url, account, null, send, fail);
      const admin = url.pathname.startsWith("/api/v1/admin/");
      if (req.method === "GET" && (admin || ["GET /api/v1/terms","GET /api/v1/courses"].includes(route))) {
        return catalog.handle(req.method, url, account, null, send, fail);
      }
      const courseRoute = /^[/]api[/]v1[/](my[/]offerings|offerings|memberships|resources|announcements)([/]|$)/.test(url.pathname);
      if (courseRoute && req.method === "GET") return classroom.handle(req.method,url,account,null,send,fail);
      if (!(shared && req.method === "PATCH") && req.method !== "POST" && route !== "PATCH /api/v1/auth/me" && !(admin && req.method === "PATCH") &&
          !(courseRoute && ["DELETE","PATCH"].includes(req.method))) return fail(404, "NOT_FOUND");
      const token = cookies.get("tahub_demo_csrf");
      if (!token || req.headers["x-csrftoken"] !== token) return fail(403, "CSRF_FAILED");
      if (route === "POST /api/v1/auth/logout") {
        if (!sessions.delete(sid)) return fail(401, "NOT_AUTHENTICATED");
        res.setHeader("Set-Cookie", cookie("tahub_demo", "") + "; Max-Age=0");
        return send(204);
      }
      let raw = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > (courseRoute ? 32768 : 8192)) return fail(413, "INVALID_INPUT");
      }
      const body = JSON.parse(raw || "{}");
      if (account && sessions.get(sid) !== account) return fail(401, "NOT_AUTHENTICATED");
      if (shared) return community(req.method,url,account,body,send,fail);
      if (accountRoute) return accounts.handle(req.method, url, account, body, send, fail);
      if (route === "PATCH /api/v1/auth/me") {
        if (!account) return fail(401, "NOT_AUTHENTICATED");
        if (account.id !== body.account_id) return fail(403, "FORBIDDEN");
        if (!["fa", "en"].includes(body.preferred_language)) return fail(400, "INVALID_INPUT", "preferred_language");
        account.preferred_language = body.preferred_language;
        return send(200, account);
      }
      if (admin) return catalog.handle(req.method, url, account, body, send, fail);
      if (courseRoute) return classroom.handle(req.method,url,account,body,send,fail);
      const { password, full_name, student_number, username } = body;
      if (typeof password !== "string" || !password) return fail(400, "INVALID_PASSWORD", "password");
      let user;
      const login = route === "POST /api/v1/auth/login";
      const requestReview = route === "POST /api/v1/auth/reactivation-requests";
      if (login || requestReview) {
        const record = users.get(String(body.identifier).trim().toLowerCase());
        if (!record || !record.hash.equals(scryptSync(password, record.salt, 32))) return fail(400, "INVALID_CREDENTIALS");
        user = record.user;
        if (requestReview) return accounts.request(user, send, fail);
        if (!user.is_active) return fail(403, "ACCOUNT_INACTIVE");
      } else {
        if (typeof full_name !== "string" || !full_name.trim() || full_name.length > 100) return fail(400, "INVALID_FULL_NAME", "full_name");
        if (password.length < 8 || password.length > 64) return fail(400, "INVALID_PASSWORD", "password");
        if (password !== body.password_confirm) return fail(400, "PASSWORD_MISMATCH", "password_confirm");
        if (route === "POST /api/v1/auth/students") {
          const major = majors.find(m => m.id === body.major_id);
          if (!major) return fail(400, "INVALID_MAJOR", "major_id");
          if (typeof student_number !== "string" || !/^\d{4,20}$/.test(student_number)) return fail(400, "INVALID_STUDENT_NUMBER", "student_number");
          const { digits, min_year, max_year } = catalog.settings;
          const year = Number(student_number.slice(0, 3));
          if (student_number.length !== digits || year < min_year || year > max_year) return fail(400, "INVALID_STUDENT_NUMBER", "student_number");
          if (users.has(student_number)) return fail(409, "STUDENT_NUMBER_ALREADY_EXISTS", "student_number");
          user = addUser(full_name.trim(), student_number, password, major);
        } else if (route === "POST /api/v1/auth/professors") {
          const invite = catalog.validInvite(body.invite_code);
          if (!invite) return fail(400, "INVALID_INVITE_CODE", "invite_code");
          if (typeof username !== "string" || !/^(?!\d+$)[a-zA-Z0-9_.]{3,50}$/.test(username)) return fail(400, "INVALID_USERNAME", "username");
          if (users.has(username.toLowerCase())) return fail(409, "USERNAME_ALREADY_EXISTS", "username");
          user = addUser(full_name.trim(), username, password, null);
          invite.status = "used";
        } else return fail(404, "NOT_FOUND");
      }
      sessions.delete(sid);
      const next = randomUUID();
      sessions.set(next, user);
      res.setHeader("Set-Cookie", [cookie("tahub_demo", next), cookie("tahub_demo_csrf", randomUUID())]);
      return send(login ? 200 : 201, user);
    } catch {
      return fail(400, "INVALID_INPUT");
    }
  });
}
