export default function BookCard({ book, busy, onEdit, onPatch, onDelete }) {
  return (
    <article className="book-card">
      <p className="eyebrow">
        {book.genre} · {book.year}
      </p>
      <h3>{book.title}</h3>
      <p className="author">{book.author}</p>
      <div className="book-controls">
        <label className="checkbox">
          <input
            type="checkbox"
            checked={book.read}
            disabled={busy}
            onChange={() =>
              onPatch(book.id, {
                read: !book.read,
                ...(!book.read ? {} : { rating: null }),
              })
            }
          />
          {book.read ? "Read" : "Unread"}
        </label>
        <label>
          Rating
          <select
            aria-label={`Rating for ${book.title}`}
            value={book.rating ?? ""}
            disabled={busy || !book.read}
            onChange={(event) =>
              onPatch(book.id, {
                rating:
                  event.target.value === "" ? null : Number(event.target.value),
              })
            }
          >
            <option value="">Not rated</option>
            {[1, 2, 3, 4, 5].map((value) => (
              <option key={value} value={value}>
                {value} / 5
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="actions">
        <button
          disabled={busy}
          className="secondary"
          onClick={() => onEdit(book)}
        >
          Edit
        </button>
        <button
          disabled={busy}
          className="danger"
          onClick={() => onDelete(book.id)}
        >
          Delete
        </button>
      </div>
    </article>
  );
}
