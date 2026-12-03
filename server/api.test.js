import test from "node:test";
import assert from "node:assert/strict";
import { app } from "./server.js";
const server = app.listen(0);
await new Promise((resolve) => server.once("listening", resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const send = (path, method = "GET", body) =>
  fetch(base + path, {
    method,
    ...(body === undefined
      ? {}
      : {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
  });
const valid = {
  title: "Test & Query",
  author: "Test Author",
  year: 2020,
  genre: "other",
};
test.after(() => server.close());
test("full resource lifecycle, validation, query combinations and error contracts", async () => {
  const start = await (await send("/api/stats")).json();
  assert.equal(start.total, 6);
  assert.equal(start.read + start.unread, start.total);
  const created = await send("/api/books", "POST", {
    ...valid,
    id: 8000,
    extra: "ignored",
  });
  assert.equal(created.status, 201);
  const book = await created.json();
  assert.notEqual(book.id, 8000);
  assert.equal(book.extra, undefined);
  assert.equal(book.read, false);
  assert.equal(book.rating, null);
  assert.equal(created.headers.get("location"), `/api/books/${book.id}`);
  assert.equal(
    (
      await send("/api/books", "POST", {
        ...valid,
        title: "  TEST & QUERY  ",
        author: "test author",
      })
    ).status,
    409,
  );
  assert.equal((await send(`/api/books/${book.id}`)).status, 200);
  for (const path of [
    "/api/books/nope",
    "/api/books/0",
    "/api/books/1.5",
    "/api/books/9007199254740992",
    "/api/books?genre=fiction&genre=history",
    "/api/books?read=yes",
    "/api/books?sort=id",
    "/api/books?order=up",
    "/api/books?limit=0",
    "/api/books?limit=51",
    "/api/books?page=1.2",
    "/api/books?q=x&q=y",
    "/api/books?genre=invalid",
  ]) {
    assert.equal((await send(path)).status, 400, path);
  }
  for (const body of [
    null,
    [],
    {},
    { ...valid, year: "2020" },
    { ...valid, title: " " },
    { ...valid, author: "x".repeat(101) },
    { ...valid, year: 999 },
    { ...valid, year: new Date().getFullYear() + 1 },
    { ...valid, read: "false" },
    { ...valid, rating: 4 },
    { ...valid, read: true, rating: 6 },
  ]) {
    assert.equal(
      (await send("/api/books", "POST", body)).status,
      400,
      JSON.stringify(body),
    );
  }
  assert.equal(
    (await send(`/api/books/${book.id}`, "PUT", { title: "Incomplete" }))
      .status,
    400,
  );
  const replacement = await (
    await send(`/api/books/${book.id}`, "PUT", {
      ...valid,
      title: "Replaced",
      read: true,
      rating: 3,
    })
  ).json();
  assert.equal(replacement.title, "Replaced");
  assert.equal(replacement.rating, 3);
  const patch = await (
    await send(`/api/books/${book.id}`, "PATCH", {
      rating: 5,
      id: 9000,
      unknown: 2,
    })
  ).json();
  assert.equal(patch.title, "Replaced");
  assert.equal(patch.rating, 5);
  assert.equal(patch.id, book.id);
  assert.equal(
    (await send(`/api/books/${book.id}`, "PATCH", { read: false })).status,
    400,
  );
  assert.equal(
    (
      await send(`/api/books/${book.id}`, "PATCH", {
        title: "The Hobbit",
        author: "J. R. R. Tolkien",
      })
    ).status,
    409,
  );
  const unrate = await (
    await send(`/api/books/${book.id}`, "PATCH", { read: false, rating: null })
  ).json();
  assert.equal(unrate.rating, null);
  const result = await (
    await send(
      "/api/books?genre=other&q=TEST%20AUTHOR&read=false&sort=title&order=desc&limit=1&page=1",
    )
  ).json();
  assert.equal(result.length, 1);
  assert.equal(result[0].id, book.id);
  for (const order of ["asc", "desc"]) {
    const sorted = await (
      await send(`/api/books?sort=rating&order=${order}`)
    ).json();
    const firstNull = sorted.findIndex((book) => book.rating === null);
    assert.ok(sorted.slice(firstNull).every((book) => book.rating === null));
  }
  const defaultOrder = await (await send("/api/books")).json();
  assert.deepEqual(
    defaultOrder.map((book) => book.id),
    [1, 2, 3, 4, 5, 6, book.id],
  );
  const malformed = await fetch(base + "/api/books", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{bad",
  });
  assert.equal(malformed.status, 400);
  assert.match((await malformed.json()).error, /Malformed/);
  assert.equal((await send("/api/unknown")).status, 404);
  const crash = await send("/api/crash");
  assert.equal(crash.status, 500);
  assert.deepEqual(await crash.json(), { error: "Something went wrong" });
  const preflight = await fetch(base + "/api/books", {
    method: "OPTIONS",
    headers: {
      Origin: "http://localhost:5173",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type",
    },
  });
  assert.equal(preflight.status, 204);
  assert.equal(
    preflight.headers.get("access-control-allow-origin"),
    "http://localhost:5173",
  );
  assert.match(preflight.headers.get("access-control-allow-methods"), /POST/);
  const beforeDelete = await (await send("/api/stats")).json();
  assert.equal(beforeDelete.total, 7);
  const removed = await send(`/api/books/${book.id}`, "DELETE");
  assert.equal(removed.status, 204);
  assert.equal(await removed.text(), "");
  assert.equal((await send(`/api/books/${book.id}`, "DELETE")).status, 404);
  assert.equal((await send(`/api/books/${book.id}`)).status, 404);
  assert.equal((await (await send("/api/stats")).json()).total, 6);
  // Store read snapshots and returned objects must not expose mutable storage.
  const store = await import("./booksStore.js");
  const snapshot = await store.getBooks();
  snapshot[0].title = "tampered";
  snapshot.pop();
  assert.equal((await store.getBook(1)).title, "The Hobbit");
  const unique = { ...valid, title: "Concurrent duplicate" };
  const attempts = await Promise.all([
    send("/api/books", "POST", unique),
    send("/api/books", "POST", unique),
  ]);
  assert.deepEqual(
    attempts.map((response) => response.status).sort(),
    [201, 409],
  );
  const newBook = await attempts
    .find((response) => response.status === 201)
    .json();
  await send(`/api/books/${newBook.id}`, "DELETE");
  for (const item of await store.getBooks())
    await store.updateBook(item.id, { read: false, rating: null }, true);
  assert.equal((await store.getStats()).averageRating, null);
});
