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
  async function request(path, status, body, method = body ? "POST" : "GET") {
    const response = await fetch(base + path, {
      method,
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
  async function login(identifier) {
    await csrf();
    await request("auth/login/", 200, { identifier, password: credentials.password });
    await csrf();
  }
  const invites = "admin/invite-codes/";
  await t.test("admin routes reject other roles and require CSRF", async () => {
    await login("demo.prof");
    await request(invites, 403);
    await login(credentials.identifier);
    await request("admin/terms/", 403, { code: "4052", start_as_current: true });
    await login("demo.admin");
    token = "";
    await request("admin/majors/1/", 403, { name: "test" }, "PATCH");
    await csrf();
  });
  await t.test("term activation keeps one current term", async () => {
    const term = { code: "4052", start_as_current: false };
    await request("admin/terms/", 400, { ...term, code: "1051" });
    const row = await request("admin/terms/", 201, term);
    await request("admin/terms/", 409, term);
    await request("admin/terms/"+row.id+"/activate/", 200, {});
    assert.deepEqual((await request("terms/", 200)).results.filter(t=>t.is_active).map(t=>t.code), ["4052"]);
  });
  await t.test("catalog changes are reflected in lists", async () => {
    const major = await request("admin/majors/", 201, {name:"الف"});
    await request("admin/majors/"+major.id+"/", 200, {name:"ب"}, "PATCH");
    assert.equal((await request("majors/", 200)).results[0].name,"ب");
    const course = await request("admin/courses/", 201, {name:"درس",code:"cs2"});
    await request("admin/courses/", 409, {name:"درس",code:"CS2"});
    await request("admin/courses/"+course.id+"/",200,{name:"جدید"},"PATCH");
    assert.equal((await request("courses/",200)).results[0].name,"جدید");
    await request("admin/courses/999/",404,{name:"درس"},"PATCH");
  });
  await t.test("invalid ranges fail and new settings apply to registration",async()=>{
    const path="admin/student-number-settings/";
    const settings={digits:10,min_year:401,max_year:404};
    await request(path,400,{...settings,min_year:405},"PATCH");
    await request(path,400,{...settings,digits:3},"PATCH");
    await request(path,200,settings,"PATCH");
    assert.deepEqual(await request(path,200),settings);
    await request("auth/students/",400,{full_name:"نمونه",student_number:"4001234567",major_id:1,password:credentials.password,password_confirm:credentials.password});
  });
  await t.test("masked invitations, revocation and single consumption",async()=>{
    const first=await request(invites,201,{for_name:"test"});
    const list=await request(invites+"?status=active",200);
    const item=list.results[0];
    assert.equal(first.code.length,10);
    assert.equal(item.masked_code,"******"+first.code.slice(-4));
    assert.ok(!JSON.stringify(list).includes(first.code) && !("hash" in item));
    await request(invites+item.id+"/revoke/",200,{});
    await request(invites+item.id+"/revoke/",409,{});
    const body={full_name:"استاد",username:"invite.prof",password:credentials.password,password_confirm:credentials.password,invite_code:first.code};
    const revoked=await request("auth/professors/",400,body);
    body.invite_code=(await request(invites,201,{})).code;
    await request("auth/professors/",201,body);
    await csrf();
    assert.deepEqual(await request("auth/professors/",400,body),revoked);
  });
});
