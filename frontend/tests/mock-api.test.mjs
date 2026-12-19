import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createMockApi } from "../scripts/mock-api.mjs";

test("local rehearsal HTTP flow", async (t) => {
  const api = createMockApi().listen(0, "127.0.0.1");
  await once(api, "listening");
  t.after(() => { api.close(); api.closeAllConnections(); });
  const base = "http://127.0.0.1:" + api.address().port + "/api/v1/";
  const jar = new Map();
  let token = "";
  async function request(path, status, body) {
    const response = await fetch(base + path, {
      method: body ? "POST" : "GET",
      headers: { Cookie: [...jar].map(([k, v]) => k + "=" + v).join("; "), "X-CSRFToken": token },
      body: body && JSON.stringify(body),
    });
    assert.equal(response.status, status, path);
    for (const cookie of response.headers.getSetCookie()) {
      const [key, value] = cookie.split(";")[0].split("=");
      jar.set(key, value);
    }
    if (status !== 204) return response.json();
  }
  async function csrf() { token = (await request("auth/csrf/", 200)).csrf_token; }
  const credentials = { identifier: "40312345678", password: "DemoOnly123!" };
  await t.test("session and CSRF required", async () => {
    await request("auth/me/", 401);
    await request("auth/login/", 403, credentials);
  });
  await t.test("search and pagination", async () => {
    assert.equal((await request("majors/?page=2", 200)).results.length, 1);
    assert.equal((await request("majors/?query=آمار", 200)).results[0].id, 21);
  });
  await t.test("login, reload, token rotation, logout", async () => {
    await csrf();
    await request("auth/login/", 400, { ...credentials, password: "incorrect" });
    const student = await request("auth/login/", 200, credentials);
    assert.equal(student.role, "student");
    assert.deepEqual(await request("auth/me/", 200), student);
    await request("auth/logout/", 403, {});
    await csrf();
    await request("auth/logout/", 204, {});
    await request("auth/me/", 401);
    await csrf();
    assert.equal((await request("auth/login/", 200, { ...credentials, identifier: "demo.prof" })).role, "professor");
  });
  const common = { full_name: "Test", password: "Sample123!", password_confirm: "Sample123!" };
  await t.test("student sign-up, automatic session and duplicate", async () => {
    await csrf();
    const data = { ...common, student_number: "40322222222", major_id: 1 };
    const student = await request("auth/students/", 201, data);
    assert.deepEqual(await request("auth/me/", 200), student);
    await csrf();
    await request("auth/students/", 409, data);
  });
  await t.test("one-use professor invitation", async () => {
    await csrf();
    const data = { ...common, username: "test.prof", invite_code: "DEMO123456" };
    await request("auth/professors/", 201, data);
    await csrf();
    assert.equal((await request("auth/professors/", 400, { ...data, username: "test.other" })).code, "INVALID_INVITE_CODE");
  });
  await t.test("course ownership, enrollment and reload across three sessions", async () => {
    const other = new Map(jar);
    const switchTo = cookies => {
      jar.clear();
      for (const [name, value] of cookies) jar.set(name, value);
    };
    jar.clear();
    await csrf();
    await request("auth/login/", 200, { ...credentials, identifier: "demo.prof" });
    await csrf();
    const owner = new Map(jar);
    const payload = { course_id: "demo-1", term_id: "1405-1" };
    const created = await request("offerings/", 201, payload);
    assert.ok(created.join_code);
    await request("offerings/", 409, payload);
    const path = "offerings/" + created.id + "/";
    assert.equal((await request(path + "members/", 200)).results.length, 0);
    switchTo(other);
    await request(path + "members/", 403);
    assert.equal((await request("my/offerings/", 200)).results.length, 0);
    jar.clear();
    await request("offerings/", 401);
    await csrf();
    await request("auth/login/", 200, credentials);
    await csrf();
    await request("offerings/", 403, payload);
    const list = await request("offerings/", 200);
    assert.equal(list.results[0].id, created.id);
    assert.equal(JSON.stringify(list).includes(created.join_code), false);
    await request(path + "members/", 403);
    await request(path + "join/", 400, { join_code: "wrong" });
    assert.equal((await request("my/offerings/", 200)).results.length, 0);
    const code = { join_code: created.join_code };
    await request(path + "join/", 201, code);
    await request(path + "join/", 409, code);
    await request(path + "members/", 403);
    await request("auth/logout/", 204, {});
    await csrf();
    await request("auth/login/", 200, credentials);
    const mine = await request("my/offerings/", 200);
    assert.deepEqual(mine.results.map(item => item.id), [created.id]);
    assert.equal(mine.results[0].joined, true);
    switchTo(owner);
    assert.equal((await request(path + "members/", 200)).results.length, 1);
    assert.equal((await request("my/offerings/", 200)).results[0].owner, true);
  });
});
