import express from "express";
import cors from "cors";
import { fileURLToPath } from "node:url";
import {
  getBooks,
  getBook,
  getStats,
  createBook,
  updateBook,
  deleteBook,
} from "./booksStore.js";
import { validateId, validateQuery, selectBooks } from "./validate.js";
export const app = express();
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl}`);
  next();
});
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json());
app.get("/api/books", async (req, res) => {
  const query = validateQuery(req.query);
  return res.json(selectBooks(await getBooks(), query));
});
app.get("/api/books/:id", async (req, res) => {
  const book = await getBook(validateId(req.params.id));
  if (!book) return res.status(404).json({ error: "Book not found." });
  return res.json(book);
});
app.get("/api/stats", async (req, res) => res.json(await getStats()));
app.post("/api/books", async (req, res) => {
  const book = await createBook(req.body);
  return res.status(201).location(`/api/books/${book.id}`).json(book);
});
app.put("/api/books/:id", async (req, res) =>
  res.json(await updateBook(validateId(req.params.id), req.body)),
);
app.patch("/api/books/:id", async (req, res) =>
  res.json(await updateBook(validateId(req.params.id), req.body, true)),
);
app.delete("/api/books/:id", async (req, res) => {
  await deleteBook(validateId(req.params.id));
  return res.status(204).end();
});
// Deliberate teaching endpoint, documented in README.
app.get("/api/crash", async () => {
  throw new Error("Deliberate async error demonstration");
});
app.use((req, res) => res.status(404).json({ error: "Not found" }));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === "entity.parse.failed")
    return res.status(400).json({ error: "Malformed JSON body." });
  if (error.type === "entity.too.large")
    return res.status(413).json({ error: "JSON body is too large." });
  if ([400, 404, 409].includes(error.status))
    return res.status(error.status).json({ error: error.message });
  console.error(error);
  return res.status(500).json({ error: "Something went wrong" });
});
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = process.env.PORT || 3000;
  app.listen(port, () =>
    console.log(`Reading List API: http://localhost:${port}`),
  );
}
