export default function Stats({ stats }) {
  return (
    <section aria-label="Reading statistics" className="stats">
      <div>
        <span>Total books</span>
        <strong>{stats?.total ?? "—"}</strong>
      </div>
      <div>
        <span>Read</span>
        <strong>{stats?.read ?? "—"}</strong>
      </div>
      <div>
        <span>Unread</span>
        <strong>{stats?.unread ?? "—"}</strong>
      </div>
      <div>
        <span>Average rating</span>
        <strong>
          {stats
            ? stats.averageRating === null
              ? "Not rated"
              : `${stats.averageRating.toFixed(1)} / 5`
            : "—"}
        </strong>
      </div>
      {stats && (
        <p className="genres">
          {Object.entries(stats.byGenre)
            .map(([genre, count]) => `${genre}: ${count}`)
            .join(" · ") || "No genres yet"}
        </p>
      )}
    </section>
  );
}
