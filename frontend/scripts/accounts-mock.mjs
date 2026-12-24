// Provisional WT-S01 endpoints, confined to the local development server.
export function createAccounts(users, sessions, classroom) {
  const archived = new Map();
  const pending = new Set();
  const size = () => users.size + archived.size;
  function request(user, send, fail) {
    if (user.is_active || user.role === "admin")
      return fail(409, "INVALID_STATE");
    const existing = pending.has(user.id);
    pending.add(user.id);
    return send(existing ? 200 : 201, { status: "pending" });
  }
  function handle(method, url, actor, body, send, fail) {
    if (!actor) return fail(401, "NOT_AUTHENTICATED");
    if (actor.role !== "admin") return fail(403, "FORBIDDEN");
    const rows = [...users.values()]
      .map((record) => record.user)
      .concat([...archived.values()]);
    const present = (user) => ({
      id: user.id,
      role: user.role,
      full_name: user.full_name,
      username: user.username,
      student_number: user.student_number,
      released_student_number: user.released_student_number ?? null,
      is_active: user.is_active,
      pending: pending.has(user.id),
    });
    const path = url.pathname.replace(/\/$/, "");
    if (method === "GET" && path === "/api/v1/admin/accounts") {
      const q = (url.searchParams.get("query") || "").trim().toLowerCase();
      const filter = url.searchParams.get("status") || "all";
      const page = Number(url.searchParams.get("page") || 1);
      if (
        !Number.isSafeInteger(page) ||
        page < 1 ||
        !["all", "active", "inactive", "pending", "released"].includes(filter)
      )
        return fail(400, "INVALID_INPUT");
      const results = rows
        .filter(
          (u) =>
            [
              u.full_name,
              u.username,
              u.student_number,
              u.released_student_number,
            ].some((s) => s?.toLowerCase().includes(q)) &&
            (filter === "all" ||
              (filter === "active" && u.is_active) ||
              (filter === "inactive" && !u.is_active) ||
              (filter === "pending" && pending.has(u.id)) ||
              (filter === "released" && u.released_student_number)),
        )
        .sort((a, b) => a.id - b.id);
      const link = (n) => {
        const u = new URL(url);
        u.searchParams.set("page", n);
        return u.pathname + u.search;
      };
      return send(200, {
        count: results.length,
        results: results.slice((page - 1) * 20, page * 20).map(present),
        next: page * 20 < results.length ? link(page + 1) : null,
        previous: page > 1 ? link(page - 1) : null,
      });
    }
    const action = path.match(
      /^\/api\/v1\/admin\/accounts\/(\d+)\/(activate|deactivate|approve|reject|release)$/,
    );
    if (method !== "POST" || !action) return fail(404, "NOT_FOUND");
    const user = rows.find((u) => u.id === Number(action[1]));
    if (!user) return fail(404, "NOT_FOUND");
    if (user.id === actor.id) return fail(403, "FORBIDDEN");
    const conflict = () => fail(409, "INVALID_STATE");
    if (archived.has(user.id)) return conflict();
    const op = action[2];
    if (op === "deactivate") {
      if (!user.is_active) return conflict();
      user.is_active = false;
      for (const [sid, account] of sessions)
        if (account.id === user.id) sessions.delete(sid);
    } else {
      if (user.is_active) return conflict();
      if (op === "release") {
        if (user.role !== "student" || !user.student_number) return conflict();
        if (body.student_number !== user.student_number)
          return fail(400, "NUMBER_MISMATCH");
        classroom.release(user);
        users.delete(user.student_number);
        user.released_student_number = user.student_number;
        user.student_number = null;
        archived.set(user.id, user);
      } else {
        if ((op === "approve" || op === "reject") && !pending.has(user.id))
          return conflict();
        if (op !== "reject") {
          user.is_active = true;
          if (user.role === "student") classroom.registered(user);
        }
      }
      pending.delete(user.id);
    }
    return send(200, present(user));
  }
  return { size, request, handle };
}
