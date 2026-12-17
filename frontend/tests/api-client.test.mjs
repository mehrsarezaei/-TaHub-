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
