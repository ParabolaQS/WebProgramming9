import { useEffect, useState } from 'react';
import { listBooks } from './api/books.js';
import Filters from './components/Filters.jsx';
export default function App() {
  const [filters, setFilters] = useState({ q: '', genre: '', read: '', sort: '', order: 'asc', page: 1, limit: 12 });
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError('');
    listBooks(filters, controller.signal).then(data => {
      if (!controller.signal.aborted) setBooks(data);
    }).catch(error => { if (!controller.signal.aborted) setError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [filters]);
  return <main><h1>Reading List</h1><Filters filters={filters} onChange={setFilters} />{loading ? <p>Loading books…</p> : error ? <p role="alert">{error}</p> : books.length ? books.map(book => <p key={book.id}>{book.title}</p>) : <p>No matching books.</p>}</main>;
}
