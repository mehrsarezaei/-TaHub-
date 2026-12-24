import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const source = await readFile(new URL("../src/lib/api/client.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { apiRequest, ApiError } = await import(
  "data:text/javascript;base64," + Buffer.from(outputText).toString("base64")
);

test("API transport", async (t) => {
  const originalFetch = globalThis.fetch;
  const originalUrl = process.env.NEXT_PUBLIC_API_URL;
  process.env.NEXT_PUBLIC_API_URL = "http://127.0.0.1:8000/api/v1/";
  t.after(() => {
    globalThis.fetch = originalFetch;
    if (originalUrl === undefined) delete process.env.NEXT_PUBLIC_API_URL;
    else process.env.NEXT_PUBLIC_API_URL = originalUrl;
  });

  await t.test("JSON request and credentials", async () => {
    globalThis.fetch = async (url, init) => {
      assert.equal(String(url), "http://127.0.0.1:8000/api/v1/auth/login/");
      assert.equal(init.method, "POST");
      assert.equal(init.credentials, "include");
      assert.equal(init.cache, "no-store");
      assert.equal(init.headers.get("X-CSRFToken"), "example");
      assert.equal(init.headers.get("Content-Type"), "application/json");
      assert.deepEqual(JSON.parse(init.body), { identifier: "demo" });
      return Response.json({ id: 1 });
    };
    assert.deepEqual(await apiRequest("/auth/login/", {
      method: "POST", body: { identifier: "demo" }, csrfToken: "example",
    }), { id: 1 });
  });
  await t.test("204 response", async () => {
    globalThis.fetch = async () => new Response(null, { status: 204 });
    assert.equal(await apiRequest("auth/logout/", { method: "POST" }), undefined);
  });
  await t.test("structured error", async () => {
    globalThis.fetch = async () => Response.json({
      code: "INVALID_JOIN_CODE", message: "Invalid", field: "join_code",
    }, { status: 400 });
    await assert.rejects(apiRequest("offerings/1/join/"), (e) =>
      e instanceof ApiError && e.status === 400 &&
      e.code === "INVALID_JOIN_CODE" && e.field === "join_code");
  });
  await t.test("non-JSON error", async () => {
    globalThis.fetch = async () => new Response("Forbidden", { status: 403 });
    await assert.rejects(apiRequest("auth/me/"), { code: "HTTP_403", status: 403 });
  });
  await t.test("invalid success response", async () => {
    globalThis.fetch = async () => new Response("not JSON");
    await assert.rejects(apiRequest("majors/"), { code: "INVALID_RESPONSE" });
  });
  await t.test("network failure", async () => {
    globalThis.fetch = async () => { throw new TypeError("offline"); };
    await assert.rejects(apiRequest("majors/"), { code: "NETWORK_ERROR" });
  });
  await t.test("reject external endpoint", async () => {
    globalThis.fetch = async () => assert.fail("must not fetch");
    await assert.rejects(apiRequest("https://example.com/"), { code: "INVALID_API_PATH" });
    await assert.rejects(apiRequest("../outside/"), { code: "INVALID_API_PATH" });
  });
  await t.test("missing configuration", async () => {
    delete process.env.NEXT_PUBLIC_API_URL;
    await assert.rejects(apiRequest("majors/"), { code: "API_NOT_CONFIGURED" });
  });
});

test("auth contract with simulated browser and API", async (t) => {
  const auth = await readFile(new URL("../src/lib/auth/session.ts", import.meta.url), "utf8");
  const combined = ts.transpileModule(source + "\n" + auth.replace('import { apiRequest, ApiError } from "../api/client";', ""), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  const session = await import("data:text/javascript;base64," + Buffer.from(combined.outputText).toString("base64"));
  const oldFetch = globalThis.fetch;
  const oldWindow = globalThis.window;
  globalThis.window = { location: { origin: "http://localhost:3000" } };
  t.after(() => {
    globalThis.fetch = oldFetch;
    if (oldWindow === undefined) delete globalThis.window;
    else globalThis.window = oldWindow;
  });
  const user = { id: 1, role: "student", full_name: "Test" };
  const token = { csrf_token: "sample" };
  const input = { endpoint: "login", body: { identifier: "1234", password: "example" } };
  const calls = [];
  function replies(...queue) {
    calls.length = 0;
    globalThis.fetch = async (url, init) => {
      calls.push({ url: String(url), ...init });
      const value = queue.shift();
      return value instanceof Response ? value : Response.json(value);
    };
  }
  for (const endpoint of ["login", "students", "professors"]) {
    await t.test(endpoint + " refreshes CSRF and verifies session", async () => {
      const account = { ...user, role: endpoint === "professors" ? "professor" : "student" };
      const common = { full_name: "Test", password: "Example123", password_confirm: "Example123" };
      const body = endpoint === "login" ? input.body : endpoint === "students"
        ? { ...common, student_number: "1234", major_id: 1 }
        : { ...common, username: "test", invite_code: "AB12CD34EF" };
      replies(token, account, { csrf_token: "fresh" }, account);
      assert.deepEqual(await session.authenticate({ endpoint, body }), account);
      assert.deepEqual(calls.map(c => c.url), ["csrf", endpoint, "csrf", "me"].map(p => "http://localhost:3000/api/v1/auth/" + p + "/"));
      assert.equal(calls[1].headers.get("X-CSRFToken"), "sample");
      assert.deepEqual(JSON.parse(calls[1].body), body);
      assert.equal(calls[1].credentials, "include");
    });
  }
  await t.test("no POST without CSRF", async () => {
    replies({});
    await assert.rejects(session.authenticate(input), { code: "INVALID_RESPONSE" });
    assert.equal(calls.length, 1);
  });
  await t.test("session mismatch does not repeat submission", async () => {
    replies(token, user, token, { ...user, id: 2 });
    await assert.rejects(session.authenticate(input), { code: "SESSION_UNCONFIRMED" });
    assert.equal(calls.filter(c => c.method === "POST").length, 1);
  });
  await t.test("invalid credentials", async () => {
    replies(token, Response.json({ code: "INVALID_CREDENTIALS" }, { status: 400 }));
    await assert.rejects(session.authenticate(input), e => session.authMessage(e) === "credentials");
  });
  await t.test("expired session", async () => {
    replies(Response.json({ code: "NOT_AUTHENTICATED" }, { status: 401 }));
    await assert.rejects(session.currentUser(), { status: 401 });
  });
  await t.test("logout with CSRF", async () => {
    replies(token, new Response(null, { status: 204 }));
    await session.logout();
    assert.equal(calls[1].method, "POST");
    assert.equal(calls[1].headers.get("X-CSRFToken"), "sample");
    assert.match(calls[1].url, /auth\/logout\/$/);
  });
  await t.test("major search and pagination", async () => {
    replies({ results: [{ id: 4, name: "test" }], next: null });
    assert.equal((await session.listMajors("test", 2)).results[0].id, 4);
    assert.match(calls[0].url, /majors\/\?page=2&query=test$/);
  });
});

test("live course contract with simulated browser and API", async (t) => {
  const auth = await readFile(new URL("../src/lib/auth/session.ts", import.meta.url), "utf8");
  const courses = await readFile(new URL("../src/lib/api/courses.ts", import.meta.url), "utf8");
  const combined = ts.transpileModule(source + "\n" +
    auth.replace('import { apiRequest, ApiError } from "../api/client";', "") + "\n" +
    courses.replace('import { apiRequest, ApiError } from "./client";', "")
      .replace('import { csrf } from "../auth/session";', ""), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  const api = await import("data:text/javascript;base64," + Buffer.from(combined.outputText).toString("base64"));
  const oldFetch = globalThis.fetch;
  const oldWindow = globalThis.window;
  globalThis.window = { location: { origin: "http://localhost:3000" } };
  t.after(() => {
    globalThis.fetch = oldFetch;
    if (oldWindow === undefined) delete globalThis.window;
    else globalThis.window = oldWindow;
  });
  const calls = [];
  function replies(...queue) {
    calls.length = 0;
    globalThis.fetch = async (url, init) => {
      calls.push({ url: String(url), ...init });
      const value = queue.shift();
      return value instanceof Response ? value : Response.json(value);
    };
  }
  const offering = { id: 8, course: { id: 4, code: "CS101", name: "Algorithms" }, term: { id: 2, code: "4051", is_active: true }, professor: { id: 5, full_name: "Professor" }, enrollment_open: true };
  await t.test("search sends numeric term ID, page, and encoded query", async () => {
    replies({ results: [offering], next: null, previous: null, count: 1 });
    const data = await api.courseRead(api.pagePath("offerings/", 2, "A&B", "2"));
    assert.deepEqual(data.results, [offering]);
    assert.match(calls[0].url, /offerings\/\?page=2&query=A%26B&term=2$/);
  });
  await t.test("create uses CSRF and numeric catalog IDs", async () => {
    replies({ csrf_token: "sample" }, { ...offering, join_code: "ABC234" });
    assert.equal((await api.courseWrite("offerings/", { course_id: 4, term_id: 2 })).join_code, "ABC234");
    assert.equal(calls[1].headers.get("X-CSRFToken"), "sample");
    assert.equal(calls[1].credentials, "include");
    assert.deepEqual(JSON.parse(calls[1].body), { course_id: 4, term_id: 2 });
  });
  await t.test("join preserves backend error and does not retry POST", async () => {
    replies({ csrf_token: "sample" }, Response.json({ code: "INVALID_JOIN_CODE" }, { status: 400 }));
    await assert.rejects(api.courseWrite("offerings/8/join/", { join_code: "ABC234" }), e => api.courseError(e) === "wrong");
    assert.equal(calls.length, 2);
    assert.deepEqual(JSON.parse(calls[1].body), { join_code: "ABC234" });
  });
  await t.test("rate-limited join retains Retry-After and never automatically resubmits", async () => {
    replies({ csrf_token: "sample" }, Response.json(
      { code: "RATE_LIMITED", message: "Wait", field: null },
      { status: 429, headers: { "Retry-After": "17" } },
    ));
    await assert.rejects(api.courseWrite("offerings/8/join/", { join_code: "ABC234" }), e => {
      assert.equal(api.courseError(e), "rateLimited");
      assert.equal(e.status, 429);
      assert.equal(e.retryAfterSeconds, 17);
      assert.equal(e.field, null);
      assert.equal(api.rememberJoinCooldown(123, e, 1000), 18000);
      return true;
    });
    assert.equal(calls.length, 2);
    assert.equal(calls.filter(c => c.method === "POST").length, 1);
    assert.equal(api.readJoinCooldown(123, 17000), 18000);
    assert.equal(api.readJoinCooldown(124, 17000), 0);
    assert.equal(api.readJoinCooldown(123, 18000), 0);
  });
  await t.test("missing or malformed wait header falls back to one minute", async () => {
    for (const [index, header] of [undefined, "invalid"].entries()) {
      replies({ csrf_token: "sample" }, Response.json({ code: "RATE_LIMITED" }, {
        status: 429, headers: header ? { "Retry-After": header } : {},
      }));
      await assert.rejects(api.courseWrite("offerings/8/join/", { join_code: "ABC234" }), e => {
        assert.equal(e.retryAfterSeconds, null);
        assert.equal(api.rememberJoinCooldown(200 + index, e, 1000), 61000);
        return true;
      });
      assert.equal(calls.length, 2);
    }
  });
  await t.test("private offering lookup honors pagination without following returned URL", async () => {
    replies({ results: [], next: "https://example.com/", previous: null, count: 1 }, { results: [{ ...offering, owner: true, join_code: "ABC234" }], next: null, previous: "/api/v1/my/offerings/?page=1", count: 1 });
    assert.equal((await api.findPersonalOffering(offering)).join_code, "ABC234");
    assert.match(calls[1].url, /^http:\/\/localhost:3000\/api\/v1\/my\/offerings\/\?page=2&query=CS101&term=2$/);
  });
  await t.test("no mutation if token missing", async () => {
    replies({});
    await assert.rejects(api.courseWrite("offerings/", {}), { code: "INVALID_RESPONSE" });
    assert.equal(calls.length, 1);
  });
});

test("Persian and English interface keys and interpolation fields match", async () => {
  const signature = async (locale) => {
    const text = await readFile(new URL("../messages/" + locale + ".json", import.meta.url), "utf8");
    const keys = {};
    function visit(path, item) {
      if (typeof item === "string") {
        assert.ok(item.trim(), path);
        keys[path] = [...item.matchAll(/\{(\w+)[,}]/g)].map(m => m[1]).sort();
      } else {
        for (const [key, value] of Object.entries(item)) visit(path + "." + key, value);
      }
    }
    visit("", JSON.parse(text));
    return keys;
  };
  assert.deepEqual(await signature("en"), await signature("fa"));
});
