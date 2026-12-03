const BASE = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(
  /\/$/,
  "",
);
async function request(path, { method = "GET", body, signal } = {}) {
  const response = await fetch(`${BASE}${path}`, {
    method,
    signal,
    ...(body !== undefined
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  if (response.status === 204) return null;
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(
      `The API returned an unreadable response (HTTP ${response.status}).`,
    );
  }
  if (!response.ok)
    throw new Error(data.error || `Request failed (HTTP ${response.status}).`);
  return data;
}
export function listBooks(filters, signal) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters))
    if (value !== "") query.set(key, String(value));
  return request(`/api/books?${query}`, { signal });
}
export const getBook = (id, signal) =>
  request(`/api/books/${encodeURIComponent(id)}`, { signal });
export const getStats = (signal) => request("/api/stats", { signal });
export const createBook = (body) =>
  request("/api/books", { method: "POST", body });
export const replaceBook = (id, body) =>
  request(`/api/books/${encodeURIComponent(id)}`, { method: "PUT", body });
export const patchBook = (id, body) =>
  request(`/api/books/${encodeURIComponent(id)}`, { method: "PATCH", body });
export const deleteBook = (id) =>
  request(`/api/books/${encodeURIComponent(id)}`, { method: "DELETE" });
