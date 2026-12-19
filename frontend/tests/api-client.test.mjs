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
