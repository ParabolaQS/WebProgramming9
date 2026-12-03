import { useEffect, useState } from "react";
import {
  listBooks,
  getStats,
  createBook,
  replaceBook,
  patchBook,
  deleteBook,
} from "./api/books.js";
import Filters from "./components/Filters.jsx";
import BookForm from "./components/BookForm.jsx";
import BookCard from "./components/BookCard.jsx";
import Stats from "./components/Stats.jsx";
export default function App() {
  const [filters, setFilters] = useState({
    q: "",
    genre: "",
    read: "",
    sort: "",
    order: "asc",
    page: 1,
    limit: 12,
  });
  const [books, setBooks] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [changeError, setChangeError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);
  const [revision, setRevision] = useState(0);
  const [formVersion, setFormVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    Promise.all([
      listBooks(filters, controller.signal),
      getStats(controller.signal),
    ])
      .then(([data, summary]) => {
        if (!controller.signal.aborted) {
          setBooks(data);
          setStats(summary);
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filters, revision]);
  async function mutate(action, resetForm = false) {
    if (busy) return;
    setBusy(true);
    setChangeError("");
    try {
      await action(); // No optimistic updates: wait for server confirmation.
      if (resetForm) {
        setEditing(null);
        setFormVersion((value) => value + 1);
      }
      setRevision((value) => value + 1);
    } catch (error) {
      setChangeError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <header>
        <strong>Reading List</strong>
        <span>YOUR NEXT CHAPTER</span>
      </header>
      <main>
        <section className="intro">
          <p className="eyebrow">A LITTLE SPACE FOR YOUR BOOKS</p>
          <h1>
            Read more.
            <br />
            Remember the good ones.
          </h1>
          <p>
            Keep a reading list, track your progress and rate your favourites.
          </p>
        </section>
        <Stats stats={stats} />
        <div className="workspace">
          <section className="collection">
            <h2>Your collection</h2>
            <Filters filters={filters} onChange={setFilters} />
            {loading ? (
              <p role="status">Loading books…</p>
            ) : error ? (
              <div role="alert">
                <p>{error}</p>
                <button onClick={() => setRevision((value) => value + 1)}>
                  Retry
                </button>
              </div>
            ) : books.length ? (
              <div className="book-grid">
                {books.map((book) => (
                  <BookCard
                    key={book.id}
                    book={book}
                    busy={busy}
                    onEdit={(book) => {
                      setEditing(book);
                      setChangeError("");
                    }}
                    onPatch={(id, changes) =>
                      mutate(() => patchBook(id, changes))
                    }
                    onDelete={(id) =>
                      mutate(() => deleteBook(id), editing?.id === id)
                    }
                  />
                ))}
              </div>
            ) : (
              <p className="empty">
                No books match this view. Change your filters or add a book.
              </p>
            )}
            <div className="pagination">
              <button
                className="secondary"
                disabled={loading || filters.page === 1}
                onClick={() =>
                  setFilters((value) => ({ ...value, page: value.page - 1 }))
                }
              >
                Previous page
              </button>
              <span>Page {filters.page}</span>
              <button
                className="secondary"
                disabled={loading || books.length < filters.limit}
                onClick={() =>
                  setFilters((value) => ({ ...value, page: value.page + 1 }))
                }
              >
                Next page
              </button>
            </div>
          </section>
          <aside>
            {changeError && <p role="alert">{changeError}</p>}
            <BookForm
              key={`${editing?.id ?? "new"}-${formVersion}`}
              book={editing}
              busy={busy}
              onCancel={() => setEditing(null)}
              onSave={(data) =>
                mutate(
                  () =>
                    editing ? replaceBook(editing.id, data) : createBook(data),
                  true,
                )
              }
            />
            <p className="note">
              This demo stores books in server memory. Restarting the API
              restores the original collection.
            </p>
          </aside>
        </div>
      </main>
      <footer>Web Programming 9 · React + Express · Reading List</footer>
    </>
  );
}
