export const GENRES = ['fiction', 'non-fiction', 'science', 'history', 'fantasy', 'other'];
export function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}
export function validateId(value) {
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) {
    throw httpError(400, 'Book id must be a positive integer.');
  }
  return Number(value);
}
export function pickFields(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw httpError(400, 'Send a JSON object containing book fields.');
  return Object.fromEntries(['title', 'author', 'year', 'genre', 'read', 'rating']
    .filter(key => Object.hasOwn(body, key)).map(key => [key, body[key]]));
}
export function validateBook(body) {
  const data = { read: false, rating: null, ...pickFields(body) };
  for (const key of ['title', 'author']) {
    if (typeof data[key] !== 'string' || data[key].trim().length < 1 || data[key].trim().length > 100) {
      throw httpError(400, `${key} must be a string of 1–100 characters after trimming.`);
    }
  }
  if (!Number.isInteger(data.year) || data.year < 1000 || data.year > new Date().getFullYear()) {
    throw httpError(400, `year must be an integer from 1000 to ${new Date().getFullYear()}.`);
  }
  if (!GENRES.includes(data.genre)) throw httpError(400, `genre must be one of: ${GENRES.join(', ')}.`);
  if (typeof data.read !== 'boolean') throw httpError(400, 'read must be a boolean.');
  if (data.rating !== null && (!Number.isInteger(data.rating) || data.rating < 1 || data.rating > 5)) {
    throw httpError(400, 'rating must be null or an integer from 1 to 5.');
  }
  if (!data.read && data.rating !== null) throw httpError(400, 'Only a read book may have a rating; send rating: null when marking it unread.');
  return { ...data, title: data.title.trim(), author: data.author.trim() };
}
