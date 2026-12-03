# Assignment 9 — Reading List

A React client and Express 5 REST API for searching, filtering, sorting, adding, replacing, rating and deleting books. Books live in server memory and reset on restart.

## Install and run

Use Node.js 24 LTS. Open two terminals from the repository root:

```bash
# Terminal 1 — API, default http://localhost:3000
cd server
npm ci
npm start
# or: npm run dev
```

```bash
# Terminal 2 — React, http://localhost:5173
cd client
npm ci
cp .env.example .env
npm run dev -- --port 5173 --strictPort
```

Server settings: `PORT` (default `3000`) and `CLIENT_ORIGIN` (default `http://localhost:5173`). For example, `PORT=3001 CLIENT_ORIGIN=http://localhost:5173 npm start` changes the API port; set the client `.env` to `VITE_API_URL=http://localhost:3001` and restart Vite to match. The server reads exported environment variables; if using its `.env.example` as a real file, run `node --env-file=.env server.js` explicitly.

The client reads `VITE_API_URL` through `import.meta.env`, with a development fallback of `http://localhost:3000`. Use exactly `localhost`, not `127.0.0.1`, for the default client origin. No Vite proxy is configured.

```bash
cd server
npm test
cd ../client
npm run build
```

## File organization

- `server/server.js`: middleware, async routes, CORS, error responses and startup.
- `server/booksStore.js`: six seed books, delayed async data operations, immutable writes and computed statistics.
- `server/validate.js`: body, ID and query validation; safe filtering, copy-sorting and pagination.
- `server/api.test.js`: HTTP lifecycle, invalid input, conflict, preflight, error and immutable snapshot checks.
- `client/src/api/books.js`: every Fetch call, encoded query strings and server error translation.
- `client/src/components/`: filters, controlled add/edit form, book controls and statistics panel.
- `client/src/App.jsx`: loading/error/empty states, AbortController cleanup and server-confirmed mutations.
- `client/src/styles.css`: responsive interface styling.
- Both folders include committed lockfiles; `.env.example` files document settings. Real `.env` and `node_modules` are ignored.

## API behavior

| Method/path | Success | Typical errors |
| --- | --- | --- |
| `GET /api/books` | 200 array | 400 invalid/repeated query |
| `GET /api/books/:id` | 200 book | 400 invalid id, 404 absent |
| `POST /api/books` | 201 book and Location | 400 invalid body, 409 duplicate |
| `PUT /api/books/:id` | 200 replacement | 400, 404, 409 |
| `PATCH /api/books/:id` | 200 merged book | 400, 404, 409 |
| `DELETE /api/books/:id` | 204 empty response | 400, 404 |
| `GET /api/stats` | 200 current statistics | — |
| `GET /api/crash` | Deliberate 500 test | `{ "error": "Something went wrong" }` |

`/api/crash` is intentionally retained as the assignment's documented async-error demonstration. It logs a stack on the server but sends only the generic error to the client.

List queries combine `genre`, `read=true|false`, `q`, `sort=title|author|year|rating`, `order=asc|desc`, `limit=1..50`, and positive `page`. Defaults are ID order ascending, limit 50 and page 1. Unknown or repeated query parameters are rejected; unrated books stay last in both rating sort directions. Results are arrays; the client requests 12 per page and offers previous/next controls.

Titles/authors are trimmed and must be 1–100 characters. The year must be an integer from 1000 through the current year; genre is one of fiction, non-fiction, science, history, fantasy, other. `read` defaults to false and `rating` to null. Ratings are integers 1–5 and require `read: true`; marking a rated book unread must also send `rating: null`. IDs and unknown body fields are ignored, and case-insensitive title/author duplicates receive 409.

## Reasoning questions and experiments

### Parameters

The ID selects one specific resource, so it belongs in `/api/books/:id`; genre and sorting describe a view of the collection, so they belong in the query string. Putting ID in the query string would require a different route contract and blur the distinction between requesting one item and filtering a collection. It could work if deliberately designed that way, but every client and handler would need to follow that contract.

### Body parsing

In an isolated server copy, moving `express.json()` below the routes left `req.body` undefined in the POST handler. Posting a complete valid JSON book then returned 400 with `Send a JSON object containing book fields.` because this server validates its input before using it. Middleware must run before the handler that depends on its result.

### One response

Removing the early `return` before the missing-book 404 still sent that 404 to the client, but execution continued into `res.json(book)`. The server logged `ERR_HTTP_HEADERS_SENT: Cannot set headers after they are sent to the client`. Sending a response does not return from a JavaScript function, so the final handler returns immediately on that branch.

### PUT and PATCH

PATCH is useful for changing just a rating: the evidence changes `rating` from 4 to 5 while keeping the title and other fields. PUT is useful when an edit form submits a complete replacement containing title, author, year, genre and optional read/rating fields. A PUT missing required fields receives 400; PATCH validates the merged resource, so it cannot leave an unread book with a rating.

### CORS

With a test API on port 3010 configured for `CLIENT_ORIGIN=http://localhost:9999`, the browser client on port 5174 displayed `Failed to fetch`, while the server still logged the GET requests. A curl request with `Origin: http://localhost:5174` returned 200 plus the mismatched `Access-Control-Allow-Origin: http://localhost:9999`, demonstrating that curl does not enforce browser CORS rules. The automation's console-log interface did not expose a console entry; the observed browser error and server headers establish the mismatch without claiming a captured console message.

### Validation

Browser checks improve feedback but can be bypassed by editing the page, writing a different client or calling curl. The server must protect its own data invariants and validate bodies, route IDs, queries and duplicates independently. This is why API failures are shown in the UI even though the form also uses basic HTML constraints.

### State

The restart experiment created book 7, stopped the process, restarted it and requested that ID again. It returned 404 and the original six seed books were restored, because the array and next-ID counter exist only inside the running process. Keeping changes across restarts would require persistent storage, such as a database, which this assignment intentionally excludes.

## Self-study notes

- [MDN URLSearchParams](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams): the API module uses `set()` and string serialization so spaces, ampersands and other special characters are encoded correctly.
- [MDN localeCompare](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/localeCompare): string sorting uses its numeric comparison result, while numeric fields use subtraction; sorting happens on a new array.
- [Vite environment variables](https://vite.dev/guide/env-and-mode): client-exposed settings require the `VITE_` prefix and are replaced at build time. The API URL is public configuration, not a secret.
- [Express response API](https://expressjs.com/en/5x/api/): `res.status(204).end()` finishes deletion without a body; POST uses `res.location()` with 201.
- [MDN AbortController](https://developer.mozilla.org/en-US/docs/Web/API/AbortController): each list/statistics effect gets its own signal, cleanup aborts it and completion handlers ignore aborted work.
- [Express CORS middleware](https://expressjs.com/en/resources/middleware/cors/): the server sets one allowed origin and handles OPTIONS requests before the routes. This controls browser access to responses, not server-side authentication.

## Browser verification and preflight evidence

The browser successfully created `Browser Test Book`, changed its title using PUT, toggled it read, rated it 4 using PATCH and deleted it. Statistics changed from 6 to 7 books and back to 6, with read counts and averages refreshed after confirmed changes. A search with no matches displayed the empty state.

During the browser form submission, the server recorded this actual network sequence (UTC):

```text
2026-12-03T02:01:32.121Z OPTIONS /api/books
2026-12-03T02:01:32.129Z POST /api/books
2026-12-03T02:01:32.223Z GET /api/books?order=asc&page=1&limit=12
2026-12-03T02:01:32.225Z GET /api/stats
```

The OPTIONS preflight precedes the JSON POST because `application/json` is not a CORS-safelisted request content type. The matching preflight response captured with curl below is 204, permits `http://localhost:5173`, includes POST in `Access-Control-Allow-Methods`, and permits `content-type` in `Access-Control-Allow-Headers`. Browser Network-panel capture was unavailable through the automation interface; this written traffic evidence combines the real browser-triggered server trace with the reproduced response headers. To inspect directly, open Developer Tools → Network, submit a new book, select the OPTIONS entry and inspect Request/Response Headers.

## Challenges and tests

The main challenges were validating the result of a PATCH, preventing duplicate titles/authors even when requests overlap, keeping unrated books last and canceling stale filter requests. Store mutations wait before checking the current data and commit synchronously after validation; they return copies rather than exposing stored objects. Tests cover the lifecycle, combined queries, malformed JSON, 404/409/500 behavior, preflight headers, immutable read snapshots, concurrent duplicates and an empty average when no books are rated.

`npm test` in the server and `npm run build` in the client pass. The deliberately broken experiment copies were isolated from the submitted source.

## Captured curl evidence

Actual responses captured on 3 December 2026 follow. Creation used ID 7 on a fresh server; dynamic headers and IDs can differ after other requests.

### Statistics before creation

```bash
curl --include --silent --show-error --max-time 5 http://localhost:3000/api/stats
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 127
ETag: W/"7f-A2i3UyWka6KL/XhDlbOkS4As40I"
Date: Thu, 03 Dec 2026 01:53:37 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":6,"read":4,"unread":2,"averageRating":4.5,"byGenre":{"fantasy":1,"science":1,"fiction":2,"history":1,"non-fiction":1}}
```

### Combined query options

```bash
curl --include --silent --show-error --max-time 5 'http://localhost:3000/api/books?genre=fiction&read=false&sort=title'
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 120
ETag: W/"78-k1YtpH1i1bRyxHFj3nnSICfmnIs"
Date: Thu, 03 Dec 2026 01:53:37 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"id":3,"title":"Pride and Prejudice","author":"Jane Austen","year":1813,"genre":"fiction","read":false,"rating":null}]
```

### One book

```bash
curl --include --silent --show-error --max-time 5 http://localhost:3000/api/books/1
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 110
ETag: W/"6e-ifc3caofajoorIYMPwafSn0+dKo"
Date: Thu, 03 Dec 2026 01:53:37 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":1,"title":"The Hobbit","author":"J. R. R. Tolkien","year":1937,"genre":"fantasy","read":true,"rating":5}
```

### Create with Location

```bash
curl --include --silent --show-error --max-time 5 -X POST -H 'Content-Type: application/json' --data '{"title": "Evidence Book", "author": "API Tester", "year": 2020, "genre": "other", "read": false, "rating": null}' http://localhost:3000/api/books
```

```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Location: /api/books/7
Content-Type: application/json; charset=utf-8
Content-Length: 109
ETag: W/"6d-FW5Xqkt74YxMqvJWBWszjyHlJE8"
Date: Thu, 03 Dec 2026 01:53:37 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"read":false,"rating":null,"title":"Evidence Book","author":"API Tester","year":2020,"genre":"other","id":7}
```

### Statistics after creation

```bash
curl --include --silent --show-error --max-time 5 http://localhost:3000/api/stats
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 137
ETag: W/"89-gVhrOvDClxdpeklekhTZs8ZaGrY"
Date: Thu, 03 Dec 2026 01:53:37 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":7,"read":4,"unread":3,"averageRating":4.5,"byGenre":{"fantasy":1,"science":1,"fiction":2,"history":1,"non-fiction":1,"other":1}}
```

### Invalid body

```bash
curl --include --silent --show-error --max-time 5 -X POST -H 'Content-Type: application/json' --data '{"title": "Incomplete"}' http://localhost:3000/api/books
```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 73
ETag: W/"49-Pr6A7xAEmodnNzzlIeI78hbilYc"
Date: Thu, 03 Dec 2026 01:53:37 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"author must be a string of 1–100 characters after trimming."}
```

### Repeated query parameter

```bash
curl --include --silent --show-error --max-time 5 'http://localhost:3000/api/books?genre=fiction&genre=history'
```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 58
ETag: W/"3a-LzJRQYmxhoq2Zuvf9oUtS8qcnpA"
Date: Thu, 03 Dec 2026 01:53:37 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Query parameter genre must occur exactly once."}
```

### Missing book

```bash
curl --include --silent --show-error --max-time 5 http://localhost:3000/api/books/999999
```

```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 27
ETag: W/"1b-z2XdT0RBVuOwsYq0WL+e3NUScIM"
Date: Thu, 03 Dec 2026 01:53:37 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found."}
```

### Duplicate title and author

```bash
curl --include --silent --show-error --max-time 5 -X POST -H 'Content-Type: application/json' --data '{"title": "Evidence Book", "author": "API Tester", "year": 2020, "genre": "other", "read": false, "rating": null}' http://localhost:3000/api/books
```

```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 61
ETag: W/"3d-GBnKybuWIP+OinY/nj2iyiSjGGI"
Date: Thu, 03 Dec 2026 01:53:37 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"A book with this title and author already exists."}
```

### Full replacement

```bash
curl --include --silent --show-error --max-time 5 -X PUT -H 'Content-Type: application/json' --data '{"title": "Replaced Evidence Book", "author": "API Tester", "year": 2020, "genre": "other", "read": true, "rating": 4}' http://localhost:3000/api/books/7
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 114
ETag: W/"72-9pX/MGuhyiLdNpbjQvQRmWnTD/8"
Date: Thu, 03 Dec 2026 01:53:37 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"read":true,"rating":4,"title":"Replaced Evidence Book","author":"API Tester","year":2020,"genre":"other","id":7}
```

### Partial update preserves title

```bash
curl --include --silent --show-error --max-time 5 -X PATCH -H 'Content-Type: application/json' --data '{"rating": 5}' http://localhost:3000/api/books/7
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 114
ETag: W/"72-4q85sRJ9kJyMjHCqMkZthswbJ84"
Date: Thu, 03 Dec 2026 01:53:37 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"read":true,"rating":5,"title":"Replaced Evidence Book","author":"API Tester","year":2020,"genre":"other","id":7}
```

### Delete

```bash
curl --include --silent --show-error --max-time 5 -X DELETE http://localhost:3000/api/books/7
```

```http
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Date: Thu, 03 Dec 2026 01:53:37 GMT
Connection: keep-alive
Keep-Alive: timeout=5
```

### Repeated delete

```bash
curl --include --silent --show-error --max-time 5 -X DELETE http://localhost:3000/api/books/7
```

```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 27
ETag: W/"1b-z2XdT0RBVuOwsYq0WL+e3NUScIM"
Date: Thu, 03 Dec 2026 01:53:37 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found."}
```

### Statistics after deletion

```bash
curl --include --silent --show-error --max-time 5 http://localhost:3000/api/stats
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 127
ETag: W/"7f-A2i3UyWka6KL/XhDlbOkS4As40I"
Date: Thu, 03 Dec 2026 01:53:37 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":6,"read":4,"unread":2,"averageRating":4.5,"byGenre":{"fantasy":1,"science":1,"fiction":2,"history":1,"non-fiction":1}}
```

### Preflight headers

```bash
curl --include --silent --show-error --max-time 5 -X OPTIONS -H 'Origin: http://localhost:5173' -H 'Access-Control-Request-Method: POST' -H 'Access-Control-Request-Headers: content-type' http://localhost:3000/api/books
```

```http
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin, Access-Control-Request-Headers
Access-Control-Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE
Access-Control-Allow-Headers: content-type
Content-Length: 0
Date: Thu, 03 Dec 2026 01:53:37 GMT
Connection: keep-alive
Keep-Alive: timeout=5
```
