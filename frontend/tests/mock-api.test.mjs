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
    const payload = { course_id: 1, term_id: 1 };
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
  const root = "offerings/1/";
  let selected;
  await t.test("public preview, rotation, closure and cancellation", async () => {
    await login("demo.prof");
    const original = (await request("my/offerings/",200)).results[0].join_code;
    const rotated = (await request(root+"join-code/rotate/",200,{})).join_code;
    assert.notEqual(rotated, original);
    assert.match(rotated,/^[A-HJKMNP-Z2-9]{6}$/);
    await request(root+"join-code/",204,undefined,"DELETE");
    assert.equal((await request(root+"public-info/",200)).enrollment_open,false);
    await request(root+"cancel/",200,{});
    await request(root+"class-list/",409,{student_numbers:["40312345678"]});
    const restored = await request(root+"restore/",200,{});
    assert.ok(restored.join_code);
    assert.equal("join_code" in await request(root+"public-info/",200),false);
    await login(credentials.identifier);
    await request(root+"cancel/",403,{});
    await request(root+"leave/",200,{});
    await request(root+"join/",400,{join_code:original});
    await request(root+"join/",201,{join_code:restored.join_code});
  });
  await t.test("roster categories, pending conversion and removed student restrictions",async()=>{
    await login("demo.prof");
    const member = (await request(root+"members/",200)).results[0];
    assert.equal(member.enrollment_source,"join_code");
    await request("memberships/"+member.id+"/remove/",200,{});
    const pending="40388888888";
    await request(root+"class-list/",400,{student_numbers:Array(501).fill(pending)});
    const result=await request(root+"class-list/",200,{student_numbers:["40322222222","40322222222",pending,"40312345678","1"]});
    assert.deepEqual(Object.values(result).map(x=>x.length),[1,1,1,1,1]);
    assert.equal((await request(root+"class-list/pending/",200)).count,1);
    await request("auth/students/",201,{student_number:pending,major_id:1,full_name:"نمونه",password:credentials.password,password_confirm:credentials.password});
    assert.equal((await request("my/offerings/",200)).count,1);
    await login(credentials.identifier);
    await request(root+"join/",403,{join_code:"ABC234"});
    for(const endpoint of ["announcements/","resources/","telegram-link/","members/"])await request(root+endpoint,403);
    await login("demo.prof");
    assert.equal((await request(root+"class-list/pending/",200)).count,0);
    assert.equal((await request(root+"members/",200)).results.at(-1).enrollment_source,"class_list");
    await request("memberships/"+member.id+"/restore/",200,{});
  });
  await t.test("content limits, member reads, owner edits and safe links",async()=>{
    await request(root+"announcements/",400,{title:"a",body:"x".repeat(2001)});
    const notice=await request(root+"announcements/",201,{title:"a",body:"b"});
    const path="announcements/"+notice.id+"/";
    await request(path,200,{body:"updated"},"PATCH");
    await request(root+"resources/",400,{title:"unsafe",url:"javascript:void(0)"});
    selected=await request(root+"resources/",201,{title:"a",url:"https://example.org"});
    await request(root+"resources/",201,{title:"b",url:"https://example.org/b"});
    await request(root+"telegram-link/",400,{telegram_link:"https://t.me.invalid/a"},"PATCH");
    await request(root+"telegram-link/",200,{telegram_link:"https://t.me/class"},"PATCH");
    await login(credentials.identifier);
    assert.equal((await request(root+"announcements/",200)).results[0].body,"updated");
    assert.equal((await request(root+"telegram-link/",200)).telegram_link,"https://t.me/class");
    await request(path,403,undefined,"DELETE");
    await request(root+"resources/",403,{title:"b",url:"https://example.org"});
    await login("demo.prof");
    await request(path,204,undefined,"DELETE");
  });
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
  await t.test("archived terms are read-only and copies have independent IDs", async()=>{
    await login("demo.prof");
    await request(root+"announcements/",409,{title:"x",body:"x"});
    const source=(await request("offerings/repeatable/",200)).results[0];
    await request("offerings/repeat/",400,{source_offering_id:source.id,resource_ids:[999]});
    const copy=await request("offerings/repeat/",201,{source_offering_id:source.id,resource_ids:[selected.id]});
    const resources=(await request("offerings/"+copy.id+"/resources/",200)).results;
    assert.equal(resources.length,1);
    assert.notEqual(resources[0].id,selected.id);
    await request("resources/"+resources[0].id+"/",200,{title:"new"},"PATCH");
    await request("resources/"+resources[0].id+"/",204,undefined,"DELETE");
    assert.equal((await request(root+"resources/",200)).results.length,2);
    await login("demo.admin");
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
  await t.test("admin creates for a professor only and the professor owns the result", async () => {
    const payload = { course_id: 2, term_id: 2 };
    for (const professor_id of [undefined, 1, 3, 999]) {
      const error = await request("offerings/", 400, { ...payload, professor_id });
      assert.equal(error.code, "INVALID_PROFESSOR");
      assert.equal(error.field, "professor_id");
    }
    const created = await request("offerings/", 201, { ...payload, professor_id: 2 });
    assert.equal(created.professor.id, 2);
    await request("offerings/", 409, { ...payload, professor_id: 2 });
    await login("demo.prof");
    const mine = (await request("my/offerings/", 200)).results.find(row => row.id === created.id);
    assert.equal(mine.owner, true);
    assert.equal(mine.join_code, created.join_code);
    await login("demo.admin");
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
  await t.test("language is scoped to the signed-in account and survives a new login", async () => {
    await login("demo.admin");
    const { id } = await request("auth/me/", 200);
    const update = (language, status, account_id = id) =>
      request("auth/me/", status, { preferred_language: language, account_id }, "PATCH");
    token = "";
    await update("en", 403);
    await csrf();
    await update("en", 403, id + 1);
    await update("xx", 400);
    assert.equal((await update("en", 200)).preferred_language, "en");
    await request("auth/logout/", 204, {});
    await csrf();
    await update("fa", 401);
    await login("demo.prof");
    assert.equal((await request("auth/me/", 200)).preferred_language, "fa");
    await login("demo.admin");
    assert.equal((await request("auth/me/", 200)).preferred_language, "en");
    await update("fa", 200);
  });
});
