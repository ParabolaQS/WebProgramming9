export const GENRES = [
  "fiction",
  "non-fiction",
  "science",
  "history",
  "fantasy",
  "other",
];
export function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}
export function validateId(value) {
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) {
    throw httpError(400, "Book id must be a positive integer.");
  }
  return Number(value);
}
export function pickFields(body) {
  if (!body || typeof body !== "object" || Array.isArray(body))
    throw httpError(400, "Send a JSON object containing book fields.");
  return Object.fromEntries(
    ["title", "author", "year", "genre", "read", "rating"]
      .filter((key) => Object.hasOwn(body, key))
      .map((key) => [key, body[key]]),
  );
}
export function validateBook(body) {
  const data = { read: false, rating: null, ...pickFields(body) };
  for (const key of ["title", "author"]) {
    if (
      typeof data[key] !== "string" ||
      data[key].trim().length < 1 ||
      data[key].trim().length > 100
    ) {
      throw httpError(
        400,
        `${key} must be a string of 1–100 characters after trimming.`,
      );
    }
  }
  if (
    !Number.isInteger(data.year) ||
    data.year < 1000 ||
    data.year > new Date().getFullYear()
  ) {
    throw httpError(
      400,
      `year must be an integer from 1000 to ${new Date().getFullYear()}.`,
    );
  }
  if (!GENRES.includes(data.genre))
    throw httpError(400, `genre must be one of: ${GENRES.join(", ")}.`);
  if (typeof data.read !== "boolean")
    throw httpError(400, "read must be a boolean.");
  if (
    data.rating !== null &&
    (!Number.isInteger(data.rating) || data.rating < 1 || data.rating > 5)
  ) {
    throw httpError(400, "rating must be null or an integer from 1 to 5.");
  }
  if (!data.read && data.rating !== null)
    throw httpError(
      400,
      "Only a read book may have a rating; send rating: null when marking it unread.",
    );
  return { ...data, title: data.title.trim(), author: data.author.trim() };
}

export function validateQuery(query) {
  const allowed = ["genre", "read", "q", "sort", "order", "limit", "page"];
  for (const [key, value] of Object.entries(query)) {
    if (!allowed.includes(key))
      throw httpError(400, `Unknown query parameter: ${key}.`);
    if (typeof value !== "string")
      throw httpError(400, `Query parameter ${key} must occur exactly once.`);
  }
  if (query.genre !== undefined && !GENRES.includes(query.genre))
    throw httpError(400, "Invalid genre query parameter.");
  if (query.read !== undefined && !["true", "false"].includes(query.read))
    throw httpError(400, "read query parameter must be true or false.");
  if (
    query.sort !== undefined &&
    !["title", "author", "year", "rating"].includes(query.sort)
  )
    throw httpError(400, "sort must be title, author, year or rating.");
  if (query.order !== undefined && !["asc", "desc"].includes(query.order))
    throw httpError(400, "order must be asc or desc.");
  function integer(name, fallback, maximum = Number.MAX_SAFE_INTEGER) {
    if (query[name] === undefined) return fallback;
    if (
      !/^[1-9]\d*$/.test(query[name]) ||
      !Number.isSafeInteger(Number(query[name])) ||
      Number(query[name]) > maximum
    ) {
      throw httpError(
        400,
        `${name} must be an integer between 1 and ${maximum}.`,
      );
    }
    return Number(query[name]);
  }
  return {
    ...query,
    sort: query.sort ?? "id",
    order: query.order ?? "asc",
    limit: integer("limit", 50, 50),
    page: integer("page", 1),
  };
}
export function selectBooks(books, query) {
  const q = (query.q ?? "").toLowerCase();
  const filtered = books.filter(
    (book) =>
      (!query.genre || book.genre === query.genre) &&
      (query.read === undefined || book.read === (query.read === "true")) &&
      (book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q)),
  );
  const sorted = [...filtered].sort((a, b) => {
    const key = query.sort;
    if (key === "rating") {
      if (a.rating === null && b.rating !== null) return 1;
      if (b.rating === null && a.rating !== null) return -1;
    }
    const comparison =
      typeof a[key] === "string"
        ? a[key].localeCompare(b[key])
        : (a[key] ?? 0) - (b[key] ?? 0);
    return (query.order === "desc" ? -comparison : comparison) || a.id - b.id;
  });
  const start = (query.page - 1) * query.limit;
  return sorted.slice(start, start + query.limit);
}
