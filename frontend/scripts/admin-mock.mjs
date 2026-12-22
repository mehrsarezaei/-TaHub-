import { createHmac, randomBytes } from "node:crypto";

export function createCatalog(majors) {
  const terms = [{ id: 1, code: "4051", is_active: true }];
  const courses = [{ id: 1, code: "CS101", name: "مبانی برنامه‌سازی" }];
  const settings = { digits: 11, min_year: 397, max_year: 410 };
  const invites = [];
  const key = randomBytes(32);
  const digest = (code) => createHmac("sha256", key).update(code).digest("hex");
  const status = (row) =>
    row.status === "active" && Date.parse(row.expires_at) <= Date.now()
      ? "expired"
      : row.status;
  function issue(code, for_name) {
    const expires_at = new Date(Date.now() + 14 * 86400000).toISOString();
    invites.unshift({
      id: invites.length + 1,
      hash: digest(code),
      masked_code: "******" + code.slice(-4),
      for_name,
      expires_at,
      status: "active",
    });
    return { code, expires_at };
  }
  issue("DEMO123456", "نمونه");
  function validInvite(code) {
    if (typeof code !== "string") return;
    return invites.find(
      (i) => i.hash === digest(code) && status(i) === "active",
    );
  }
  function handle(method, url, account, body, send, fail) {
    if (!account) return fail(401, "NOT_AUTHENTICATED");
    const path = url.pathname.slice("/api/v1/".length).replace(/\/$/, "");
    if (path.startsWith("admin/") && account.role !== "admin")
      return fail(403, "FORBIDDEN");
    const invalid = () => fail(400, "INVALID_INPUT");
    const conflict = () => fail(409, "CONFLICT");
    const missing = () => fail(404, "NOT_FOUND");
    const list = (rows) => {
      const page = Number(url.searchParams.get("page") || 1);
      if (
        !Number.isSafeInteger(page) ||
        page < 1 ||
        (page > 1 && 20 * (page - 1) >= rows.length)
      )
        return missing();
      const link = (n) => {
        const u = new URL(url);
        u.searchParams.set("page", n);
        return u.pathname + u.search;
      };
      return send(200, {
        results: rows.slice((page - 1) * 20, page * 20),
        count: rows.length,
        next: page * 20 < rows.length ? link(page + 1) : null,
        previous: page > 1 ? link(page - 1) : null,
      });
    };
    if (method === "GET") {
      if (path === "terms") return send(200, { results: terms });
      if (path === "courses") {
        const q = (url.searchParams.get("query") || "").toLowerCase();
        return list(
          courses.filter((c) =>
            (c.name + " " + c.code).toLowerCase().includes(q),
          ),
        );
      }
      if (path === "admin/student-number-settings") return send(200, settings);
      if (path === "admin/invite-codes") {
        const filter = url.searchParams.get("status");
        return list(
          invites
            .map((i) => ({
              id: i.id,
              masked_code: i.masked_code,
              expires_at: i.expires_at,
              for_name: i.for_name,
              status: status(i),
            }))
            .filter((i) => !filter || filter === i.status),
        );
      }
      return missing();
    }
    const action = method + " " + path;
    if (action === "PATCH admin/student-number-settings") {
      const { digits, min_year, max_year } = body;
      if (
        ![digits, min_year, max_year].every(Number.isInteger) ||
        digits < 4 ||
        digits > 20 ||
        min_year < 0 ||
        max_year > 999 ||
        min_year > max_year
      )
        return invalid();
      return send(200, Object.assign(settings, { digits, min_year, max_year }));
    }
    if (action === "POST admin/invite-codes") {
      const name = body.for_name ?? "";
      if (typeof name !== "string" || name.length > 100) return invalid();
      return send(
        201,
        issue(randomBytes(5).toString("hex").toUpperCase(), name.trim()),
      );
    }
    const revoke = action.match(/^POST admin\/invite-codes\/(\d+)\/revoke$/);
    if (revoke) {
      const row = invites.find((i) => i.id === Number(revoke[1]));
      if (!row) return missing();
      if (status(row) !== "active") return conflict();
      row.status = "revoked";
      return send(200, { status: row.status });
    }
    const activate = action.match(/^POST admin\/terms\/(\d+)\/activate$/);
    if (activate || action === "POST admin/terms") {
      let row;
      if (activate) {
        row = terms.find((i) => i.id === Number(activate[1]));
        if (!row) return missing();
        if (row.is_active) return conflict();
      } else {
        if (
          typeof body.code !== "string" ||
          !/^[2-9][0-9]{3}$/.test(body.code) ||
          typeof body.start_as_current !== "boolean"
        )
          return invalid();
        if (terms.some((t) => t.code === body.code)) return conflict();
        row = { id: terms.length + 1, code: body.code, is_active: false };
        terms.unshift(row);
      }
      if (activate || body.start_as_current)
        for (const t of terms) t.is_active = t === row;
      return send(activate ? 200 : 201, row);
    }
    const match = action.match(
      /^(POST|PATCH) admin\/(courses|majors)(?:\/(\d+))?$/,
    );
    if (!match || Boolean(match[3]) !== (method === "PATCH")) return missing();
    const course = match[2] === "courses";
    const rows = course ? courses : majors;
    const old = rows.find((i) => i.id === Number(match[3]));
    if (match[3] && !old) return missing();
    const name = body.name === undefined ? old?.name : body.name;
    const code = body.code === undefined ? old?.code : body.code;
    if (
      typeof name !== "string" ||
      !name.trim() ||
      (course && (typeof code !== "string" || !code.trim()))
    )
      return invalid();
    const fields = {
      name: name.trim(),
      ...(course ? { code: code.trim().toUpperCase() } : {}),
    };
    if (
      rows.some(
        (i) =>
          i !== old &&
          (course ? i.code === fields.code : i.name === fields.name),
      )
    )
      return conflict();
    if (old) return send(200, Object.assign(old, fields));
    const row = { id: rows.length + 1, ...fields };
    rows.unshift(row);
    return send(201, row);
  }
  return { settings, terms, courses, validInvite, handle };
}
