import { useState } from "react";
export const GENRES = [
  "fiction",
  "non-fiction",
  "science",
  "history",
  "fantasy",
  "other",
];
export default function BookForm({ book, busy, onSave, onCancel }) {
  const [draft, setDraft] = useState(
    book
      ? { ...book, rating: book.rating ?? "" }
      : {
          title: "",
          author: "",
          year: new Date().getFullYear(),
          genre: "fiction",
          read: false,
          rating: "",
        },
  );
  function change(event) {
    const { name, value, type, checked } = event.target;
    setDraft((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
      ...(name === "read" && !checked ? { rating: "" } : {}),
    }));
  }
  function submit(event) {
    event.preventDefault();
    if (busy) return;
    onSave({
      title: draft.title,
      author: draft.author,
      year: Number(draft.year),
      genre: draft.genre,
      read: draft.read,
      rating: draft.rating === "" ? null : Number(draft.rating),
    });
  }
  return (
    <form onSubmit={submit} className="book-form">
      <fieldset disabled={busy}>
        <legend>{book ? "Edit book" : "Add a book"}</legend>
        <label>
          Title
          <input
            name="title"
            value={draft.title}
            onChange={change}
            required
            maxLength="100"
          />
        </label>
        <label>
          Author
          <input
            name="author"
            value={draft.author}
            onChange={change}
            required
            maxLength="100"
          />
        </label>
        <div className="form-row">
          <label>
            Year
            <input
              name="year"
              type="number"
              min="1000"
              max={new Date().getFullYear()}
              step="1"
              required
              value={draft.year}
              onChange={change}
            />
          </label>
          <label>
            Genre
            <select name="genre" value={draft.genre} onChange={change}>
              {GENRES.map((genre) => (
                <option key={genre}>{genre}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="checkbox">
          <input
            type="checkbox"
            name="read"
            checked={draft.read}
            onChange={change}
          />
          I have read this book
        </label>
        <label>
          Rating
          <select
            name="rating"
            disabled={!draft.read}
            value={draft.rating}
            onChange={change}
          >
            <option value="">Not rated</option>
            {[1, 2, 3, 4, 5].map((value) => (
              <option key={value} value={value}>
                {value} / 5
              </option>
            ))}
          </select>
        </label>
        <div className="actions">
          <button type="submit">
            {busy ? "Saving…" : book ? "Save replacement" : "Add book"}
          </button>
          {book && (
            <button type="button" className="secondary" onClick={onCancel}>
              Cancel edit
            </button>
          )}
        </div>
      </fieldset>
    </form>
  );
}
