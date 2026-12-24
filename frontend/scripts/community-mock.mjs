const limits = {
  building: 100,
  room: 50,
  hours: 300,
  email: 150,
  phone: 30,
  telegram: 33,
  website: 300,
  note: 300,
};
const formats = {
  email: /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/,
  phone: /^[0-9۰-۹٠-٩ +()-]+$/,
  telegram: /^@?[a-zA-Z0-9_]{5,32}$/,
  website: /^https:\/\/[^\s/]+\S*$/,
};
export function createCommunity(users, catalog, classroom) {
  const offices = new Map(),
    posts = [],
    closed = new Map();
  return (method, url, user, body, send, fail) => {
    if (!user) return fail(401, "NOT_AUTHENTICATED");
    const admin = user.role === "admin",
      read = method === "GET";
    const denied = () => fail(403, "FORBIDDEN"),
      missing = () => fail(404, "NOT_FOUND"),
      invalid = (field) => fail(400, "VALIDATION_ERROR", field);
    const path = url.pathname.slice("/api/v1/".length).replace(/\/$/, "");
    const query = url.searchParams;
    if (!read && (!body || typeof body !== "object" || Array.isArray(body)))
      return invalid("body");
    if (path.startsWith("professors")) {
      const people = Array.from(users.values(), (r) => r.user)
        .filter((u) => u.is_active && u.role === "professor")
        .map(({ id, full_name }) => ({ id, full_name }));
      if (read && path === "professors") {
        const q = (query.get("query") || "").trim().toLowerCase(),
          page = Number(query.get("page") || 1);
        if (!Number.isSafeInteger(page) || page < 1) return invalid("page");
        const rows = people.filter((p) =>
          p.full_name.toLowerCase().includes(q),
        );
        return send(200, {
          results: rows.slice((page - 1) * 20, page * 20),
          count: rows.length,
          previous: page > 1 ? String(page - 1) : null,
          next: page * 20 < rows.length ? String(page + 1) : null,
        });
      }
      const person = people.find((p) => path === "professors/" + p.id);
      if (!person) return missing();
      const term = catalog.terms.find((t) => t.is_active)?.id;
      const saved = offices.get(person.id);
      if (read)
        return send(200, {
          ...person,
          office: saved?.office || {},
          stale:
            !!saved &&
            saved.term !== term &&
            Object.values(saved.office).some(Boolean),
          offerings: classroom.taught(person.id),
        });
      if (method !== "PATCH") return missing();
      if (!admin && user.id !== person.id) return denied();
      const office = { ...saved?.office };
      for (const [key, value] of Object.entries(body)) {
        if (
          !Object.hasOwn(limits, key) ||
          typeof value !== "string" ||
          value.length > limits[key]
        )
          return invalid(key);
        const v = value.trim();
        if (v && formats[key] && !formats[key].test(v)) return invalid(key);
        if (key === "website" && v && !URL.canParse(v)) return invalid(key);
        office[key] = v;
      }
      offices.set(person.id, { office, term });
      return send(200, office);
    }
    if (read && path === "bulletins") {
      if (query.has("manage")) return admin ? send(200, posts) : denied();
      return send(
        200,
        posts.filter((p) => p.active && !closed.get(p.id).has(user.id)),
      );
    }
    const post = posts.find(
      (p) =>
        path === "bulletins/" + p.id ||
        path === "bulletins/" + p.id + "/dismiss",
    );
    if (method === "POST" && post && path.endsWith("/dismiss")) {
      if (!post.active) return missing();
      if (body.version !== post.version) return fail(409, "CONFLICT");
      closed.get(post.id).add(user.id);
      return send(200, { dismissed: true });
    }
    if (!admin) return denied();
    const create = method === "POST" && path === "bulletins";
    if (
      !create &&
      !(method === "PATCH" && post && path === "bulletins/" + post.id)
    )
      return missing();
    const next = { ...post, ...body };
    for (const [key, max] of [
      ["title", 100],
      ["text", 2000],
    ]) {
      if (
        typeof next[key] !== "string" ||
        !next[key].trim() ||
        next[key].length > max
      )
        return invalid(key);
    }
    if (
      typeof next.active !== "boolean" ||
      ("redisplay" in body && typeof body.redisplay !== "boolean")
    )
      return invalid("active");
    const row = post || { id: posts.length + 1, version: 0 };
    if (create) posts.unshift(row);
    if (create || body.redisplay) {
      closed.set(row.id, new Set());
      row.version++;
    }
    Object.assign(row, {
      title: next.title.trim(),
      text: next.text.trim(),
      active: next.active,
    });
    return send(create ? 201 : 200, row);
  };
}
