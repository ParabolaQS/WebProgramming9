import { httpError, pickFields, validateBook } from "./validate.js";
let books = [
  {
    id: 1,
    title: "The Hobbit",
    author: "J. R. R. Tolkien",
    year: 1937,
    genre: "fantasy",
    read: true,
    rating: 5,
  },
  {
    id: 2,
    title: "A Brief History of Time",
    author: "Stephen Hawking",
    year: 1988,
    genre: "science",
    read: true,
    rating: 4,
  },
  {
    id: 3,
    title: "Pride and Prejudice",
    author: "Jane Austen",
    year: 1813,
    genre: "fiction",
    read: false,
    rating: null,
  },
  {
    id: 4,
    title: "The Silk Roads",
    author: "Peter Frankopan",
    year: 2015,
    genre: "history",
    read: false,
    rating: null,
  },
  {
    id: 5,
    title: "A Room of One’s Own",
    author: "Virginia Woolf",
    year: 1929,
    genre: "non-fiction",
    read: true,
    rating: 4,
  },
  {
    id: 6,
    title: "The Left Hand of Darkness",
    author: "Ursula K. Le Guin",
    year: 1969,
    genre: "fiction",
    read: true,
    rating: 5,
  },
];
let nextId = 7;
const delay = () => new Promise((resolve) => setTimeout(resolve, 30));
export async function getBooks() {
  await delay();
  return books.map((book) => ({ ...book }));
}
export async function getBook(id) {
  await delay();
  const book = books.find((book) => book.id === id);
  return book ? { ...book } : null;
}

function ensureUnique(candidate, ignoredId) {
  if (
    books.some(
      (book) =>
        book.id !== ignoredId &&
        book.title.toLowerCase() === candidate.title.toLowerCase() &&
        book.author.toLowerCase() === candidate.author.toLowerCase(),
    )
  ) {
    throw httpError(409, "A book with this title and author already exists.");
  }
}
export async function createBook(body) {
  await delay();
  const data = validateBook(body);
  ensureUnique(data);
  const book = { ...data, id: nextId++ };
  books = [...books, book];
  return { ...book };
}
export async function updateBook(id, body, partial = false) {
  await delay();
  const existing = books.find((book) => book.id === id);
  if (!existing) throw httpError(404, "Book not found.");
  const data = validateBook(
    partial ? { ...existing, ...pickFields(body) } : body,
  );
  ensureUnique(data, id);
  const updated = { ...data, id };
  books = books.map((book) => (book.id === id ? updated : book));
  return { ...updated };
}
export async function deleteBook(id) {
  await delay();
  if (!books.some((book) => book.id === id))
    throw httpError(404, "Book not found.");
  books = books.filter((book) => book.id !== id);
}
export async function getStats() {
  const current = await getBooks();
  const rated = current.filter((book) => book.rating !== null);
  const read = current.filter((book) => book.read).length;
  return {
    total: current.length,
    read,
    unread: current.length - read,
    averageRating: rated.length
      ? rated.reduce((sum, book) => sum + book.rating, 0) / rated.length
      : null,
    byGenre: current.reduce(
      (counts, book) => ({
        ...counts,
        [book.genre]: (counts[book.genre] ?? 0) + 1,
      }),
      {},
    ),
  };
}
