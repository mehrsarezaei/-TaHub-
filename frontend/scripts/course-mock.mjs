import { randomInt } from "node:crypto";

const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function fresh(previous) {
  let code;
  do {
    code = Array.from(
      { length: 6 },
      () => alphabet[randomInt(alphabet.length)],
    ).join("");
  } while (code === previous);
  return code;
}
function validLink(value, group = false) {
  try {
    const u = new URL(value);
    return (
      !u.username &&
      !u.password &&
      (group
        ? u.protocol === "https:" &&
          ["t.me", "telegram.me"].includes(u.hostname) &&
          !u.port &&
          u.pathname.length > 1
        : ["http:", "https:"].includes(u.protocol))
    );
  } catch {
    return false;
  }
}

export function createCourses({ terms, courses, settings }, users) {
  const offerings = [],
    members = [],
    attempts = new Map();
  let contentId = 0;
  function add(o, user, enrollment_source) {
    const row = {
      id: members.length + 1,
      student_number: user.student_number,
      full_name: user.full_name,
      enrollment_source,
      status: "active",
    };
    members.push({ row, o, student: user });
    o.members.set(user.id, row);
    o.pending.delete(user.student_number);
    return row;
  }
  function release(user) {
    for (const o of offerings) {
      o.pending.delete(user.student_number);
      const row = o.members.get(user.id);
      if (row?.status === "active") row.status = "removed";
    }
  }
  function registered(user) {
    if (!user.is_active || !user.student_number) return;
    for (const o of offerings)
      if (
        o.term.is_active &&
        !o.is_cancelled &&
        o.pending.has(user.student_number) &&
        !o.members.has(user.id)
      )
        add(o, user, "class_list");
  }
  function handle(method, url, user, body, send, fail) {
    const path = url.pathname.slice(8).replace(/\/$/, "");
    const query = url.searchParams;
    const denied = () => fail(403, "FORBIDDEN"),
      missing = () => fail(404, "NOT_FOUND"),
      invalid = () => fail(400, "INVALID_INPUT"),
      conflict = () => fail(409, "CONFLICT");
    const read = method === "GET",
      post = method === "POST",
      admin = user?.role === "admin";
    const page = (rows) => {
      const n = Number(query.get("page") || 1);
      if (!Number.isSafeInteger(n) || n < 1) return invalid();
      const link = (p) => {
        const target = new URL(url);
        target.searchParams.set("page", p);
        return target.pathname + target.search;
      };
      return send(200, {
        results: rows.slice((n - 1) * 20, n * 20),
        count: rows.length,
        next: n * 20 < rows.length ? link(n + 1) : null,
        previous: n > 1 ? link(n - 1) : null,
      });
    };
    const owner = (o) => o.professor.id === user?.id;
    const active = (o) => o.members.get(user?.id)?.status === "active";
    const info = (o) => ({
      id: o.id,
      course: o.course,
      term: o.term,
      professor: o.professor,
      enrollment_open: !!o.join_code && o.term.is_active && !o.is_cancelled,
    });
    const view = (o, privateView = false) => ({
      ...info(o),
      is_cancelled: o.is_cancelled,
      owner: owner(o),
      joined: active(o),
      ...(privateView && (owner(o) || admin)
        ? {
            join_code: o.join_code,
            student_count: [...o.members.values()].filter(
              (m) => m.status === "active",
            ).length,
          }
        : {}),
    });
    const match = path.match(/^offerings\/(\d+)\/(.+)$/);
    const o = match && offerings.find((x) => x.id === Number(match[1]));
    const action = match?.[2];
    if (read && action === "public-info")
      return o ? send(200, info(o)) : missing();
    if (!user) return fail(401, "NOT_AUTHENTICATED");
    if (read && ["my/offerings", "offerings"].includes(path)) {
      const mine = path === "my/offerings";
      if (mine && admin) return denied();
      const q = (query.get("query") || "").toLowerCase();
      return page(
        offerings
          .filter(
            (x) =>
              (!mine || owner(x) || active(x)) &&
              (!query.get("term") || String(x.term.id) === query.get("term")) &&
              [x.course.name, x.course.code, x.professor.full_name].some((v) =>
                v.toLowerCase().includes(q),
              ),
          )
          .map((x) => view(x, mine)),
      );
    }
    const term = terms.find((t) => t.is_active);
    if (read && path === "offerings/repeatable") {
      if (user.role !== "professor") return denied();
      const latest = new Map();
      for (const x of offerings)
        if (owner(x) && !x.is_cancelled && !latest.has(x.course.id))
          latest.set(x.course.id, x);
      return send(200, {
        results: [...latest.values()]
          .filter((x) => !x.term.is_active)
          .map((x) => view(x)),
      });
    }
    if (post && (path === "offerings" || path === "offerings/repeat")) {
      const repeat = path.endsWith("repeat");
      if (user.role !== "professor" && (!admin || repeat)) return denied();
      const professor = admin
        ? [...users.values()].find(
            (x) =>
              x.user.is_active && x.user.id === body.professor_id && x.user.role === "professor",
          )?.user
        : user;
      if (!professor) return fail(400, "INVALID_PROFESSOR", "professor_id");
      if (!term || (!repeat && term.id !== body.term_id)) return fail(400, "INVALID_TERM", "term_id");
      const source =
        repeat && offerings.find((x) => x.id === body.source_offering_id);
      if (
        repeat &&
        (!source ||
          !owner(source) ||
          source.is_cancelled ||
          source.term.is_active ||
          offerings.find(
            (x) => owner(x) && x.course === source.course && !x.is_cancelled,
          ) !== source)
      )
        return invalid();
      const course = source
        ? source.course
        : courses.find((c) => c.id === body.course_id);
      if (!course) return invalid();
      if (
        offerings.some(
          (x) =>
            x.course === course &&
            x.term === term &&
            x.professor.id === professor.id,
        )
      )
        return fail(409, "DUPLICATE_OFFERING");
      const ids = repeat ? body.resource_ids : [];
      if (
        !Array.isArray(ids) ||
        new Set(ids).size !== ids.length ||
        ids.some((id) => !source.resources.some((r) => r.id === id))
      )
        return invalid();
      const resources = source
        ? source.resources
            .filter((r) => ids.includes(r.id))
            .map((r) => ({ ...r, id: ++contentId, source_resource_id: r.id }))
        : [];
      const row = {
        id: offerings.length + 1,
        course,
        term,
        professor: { id: professor.id, full_name: professor.full_name },
        join_code: fresh(),
        is_cancelled: false,
        members: new Map(),
        pending: new Set(),
        telegram_link: null,
        announcements: [],
        resources,
      };
      offerings.unshift(row);
      return send(201, view(row, true));
    }
    const member = path.match(/^memberships\/(\d+)\/(remove|restore)$/);
    if (post && member) {
      const entry = members[Number(member[1]) - 1];
      if (!entry) return missing();
      if (!owner(entry.o) && !admin) return denied();
      if (!entry.student.is_active || !entry.o.term.is_active || entry.o.is_cancelled) return conflict();
      const remove = member[2] === "remove";
      if (entry.row.status !== (remove ? "active" : "removed"))
        return conflict();
      entry.row.status = remove ? "removed" : "active";
      return send(200, entry.row);
    }
    const content = path.match(/^(resources|announcements)\/(\d+)$/);
    const kind = content?.[1] || action;
    if (content || kind === "announcements" || kind === "resources") {
      const target = content
        ? offerings.find((x) =>
            x[kind].some((r) => r.id === Number(content[2])),
          )
        : o;
      if (!target) return missing();
      const rows = target[kind],
        manager = admin || owner(target);
      if (!manager && !active(target)) return denied();
      if (read && !content)
        return kind === "announcements"
          ? page(rows)
          : send(200, {
              results: rows.filter(
                (r) =>
                  !query.get("category") ||
                  r.category === query.get("category"),
              ),
            });
      if (!manager) return denied();
      if (!target.term.is_active || target.is_cancelled) return conflict();
      const index = content
        ? rows.findIndex((r) => r.id === Number(content[2]))
        : -1;
      if (content && method === "DELETE") {
        rows.splice(index, 1);
        return send(204);
      }
      if (content ? method !== "PATCH" : !post) return missing();
      const notice = kind === "announcements";
      const limits = notice
        ? { title: 100, body: 2000 }
        : { title: 150, url: 500, description: 300, category: 100 };
      const fields = {};
      for (const [key, max] of Object.entries(limits)) {
        const value =
          body[key] === undefined ? (rows[index]?.[key] ?? "") : body[key];
        if (
          typeof value !== "string" ||
          value.length > max ||
          (!value.trim() && !["category", "description"].includes(key))
        )
          return invalid();
        fields[key] = value.trim();
      }
      if (!notice && !validLink(fields.url)) return invalid();
      if (content) return send(200, Object.assign(rows[index], fields));
      const row = {
        ...fields,
        id: ++contentId,
        created_at: new Date().toISOString(),
      };
      rows.unshift(row);
      return send(201, row);
    }
    if (!o) return missing();
    const manager = admin || owner(o);
    if (action === "telegram-link") {
      if (!manager && !active(o)) return denied();
      if (read) return send(200, { telegram_link: o.telegram_link });
      if (!manager) return denied();
      if (method !== "PATCH" || !o.term.is_active || o.is_cancelled)
        return conflict();
      const value = body.telegram_link;
      if (
        value !== null &&
        (typeof value !== "string" ||
          value.length > 200 ||
          !validLink(value, true))
      )
        return invalid();
      o.telegram_link = value;
      return send(200, view(o));
    }
    if (read && manager) {
      if (action === "members")
        return page(
          [...o.members.values()].filter(
            (m) => !query.get("status") || m.status === query.get("status"),
          ),
        );
      if (action === "class-list/pending")
        return page(
          [...o.pending].map((student_number) => ({ student_number })),
        );
    }
    if (!o.term.is_active) return denied();
    if (post && action === "restore" && manager) {
      if (!o.is_cancelled) return conflict();
      o.is_cancelled = false;
      o.join_code = fresh(o.previous);
      for (const { user: student } of users.values())
        if (student.role === "student") registered(student);
      return send(200, view(o, true));
    }
    if (o.is_cancelled) return fail(409, "ENROLLMENT_CLOSED");
    if (post && ["join", "leave"].includes(action)) {
      if (user.role !== "student") return denied();
      const existing = o.members.get(user.id);
      if (action === "leave") {
        if (!active(o)) return conflict();
        existing.status = "dropped";
        return send(200, existing);
      }
      const now = Date.now(),
        recent = (attempts.get(user.id) || []).filter((ts) => now - ts < 60000);
      if (recent.length >= 10) return fail(429, "RATE_LIMITED");
      attempts.set(user.id, [...recent, now]);
      if (existing?.status === "removed")
        return fail(403, "MEMBERSHIP_REMOVED");
      if (active(o)) return fail(409, "ALREADY_JOINED");
      if (!o.join_code) return fail(400, "ENROLLMENT_CLOSED");
      if (body.join_code !== o.join_code) return fail(400, "INVALID_JOIN_CODE");
      if (existing) existing.status = "active";
      return send(201, existing || add(o, user, "join_code"));
    }
    if (!manager) return denied();
    if (post && action === "class-list") {
      const numbers = body.student_numbers;
      if (!Array.isArray(numbers) || !numbers.length || numbers.length > 500)
        return invalid();
      const result = {
        enrolled: [],
        already: [],
        pending: [],
        rejected: [],
        invalid: [],
      };
      for (const n of numbers) {
        const year = Number(String(n).slice(0, 3));
        if (
          typeof n !== "string" ||
          !/^\d+$/.test(n) ||
          n.length !== settings.digits ||
          year < settings.min_year ||
          year > settings.max_year
        ) {
          result.invalid.push(String(n));
          continue;
        }
        const student = users.get(n)?.user;
        if (!student?.is_active && !o.members.has(student?.id)) {
          o.pending.add(n);
          result.pending.push(n);
          continue;
        }
        const row = o.members.get(student.id);
        if (row) {
          result[row.status === "active" ? "already" : "rejected"].push(n);
          continue;
        }
        add(o, student, "class_list");
        result.enrolled.push(n);
      }
      return send(200, result);
    }
    if (post && action === "cancel") {
      o.previous = o.join_code;
      o.is_cancelled = true;
      o.join_code = null;
      return send(200, view(o, true));
    }
    if (post && action === "join-code/rotate") {
      o.join_code = fresh(o.join_code);
      return send(200, { join_code: o.join_code });
    }
    if (method === "DELETE" && action === "join-code") {
      o.join_code = null;
      return send(204);
    }
    return missing();
  }
  const taught = id => offerings.filter(o => o.professor.id === id).map(({id,course,term}) => ({id,name:course.name,term:term.code}));
  return { handle, registered, release, taught };
}
