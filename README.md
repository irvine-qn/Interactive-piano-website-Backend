# Piano Web - Backend

Backend API for the Interactive Piano Web project (Fiano).

This project is built with **Node.js + Express.js**.

| | |
| --- | --- |
| Production API | `https://api.fiano.date` (base path `/api/v1`) |
| API docs (Swagger UI) | `https://api.fiano.date/api/docs` (local: `http://localhost:5000/api/docs`) |
| Frontend | `https://fiano.date` |
| Hosting | Railway (Singapore), database on Neon (PostgreSQL 16, Singapore). See [section 16](#16-deployment-and-cicd) |

---

## 1. Tech Stack

* Node.js 24 + Express 5
* PostgreSQL 16 (Docker for local development, Neon in production)
* Prisma ORM 7 (`prisma-client-js` + `@prisma/adapter-pg`)
* JWT authentication (`jsonwebtoken`) + password hashing (`bcryptjs`), rate limit (`express-rate-limit`)
* Security headers (`helmet`), CORS (`cors`)
* File upload (`multer`), MIDI parsing (`@tonejs/midi`), image processing (`sharp`)
* Email: Resend HTTP API in production, Nodemailer (SMTP) as an alternative
* API docs: OpenAPI 3.1 (`docs/openapi.yaml`) shown with `swagger-ui-express`
* Tests: `node:test`; lint: ESLint 9; CI: GitHub Actions

---

## 2. Project Structure

```text
Interactive-piano-website-Backend/
│
├── .github/workflows/ci.yml   # CI: npm ci, lint, test on every PR and push to develop/main
├── src/
│   ├── server.js              # Starts the HTTP server, graceful shutdown
│   ├── app.js                 # Express app: helmet, CORS, routes (API_ROUTERS), Swagger, errors
│   ├── config/env.js
│   ├── common/
│   │   ├── constants/         # auth, piano, profile, sheet constants
│   │   ├── exceptions/        # ApiError
│   │   └── middlewares/       # auth, error, upload (MIDI), image
│   ├── features/              # routes -> controller -> schema -> service -> repository
│   │   ├── auth/              # register, login, email verification, password reset
│   │   ├── users/             # current user, profile, profile images
│   │   ├── sheets/            # library, sheet detail, score, likes, views, practice sessions
│   │   ├── uploads/           # MIDI analyze/create/edit/delete, MIDI engine (midiToSheet.js)
│   │   └── workspace/         # piano configuration for the Home page
│   ├── lib/
│   │   ├── prisma.js          # shared Prisma client
│   │   ├── fileStorage.js     # original MIDI files (FILE_STORAGE)
│   │   ├── mailer.js          # Resend / SMTP / console
│   │   └── openapi.js         # loads docs/openapi.yaml for Swagger UI
│   └── data/sheets/           # sample sheets (MIDI, catalog, note JSON) for db:seed
│
├── prisma/
│   ├── schema.prisma
│   ├── seed.js
│   └── migrations/
│
├── scripts/
│   ├── midi-to-sheet.mjs       # MIDI -> sheet JSON (seed data), uses src/features/uploads/midiToSheet.js
│   ├── build-sheets.mjs        # npm run sheets:build
│   ├── auth-regression.mjs     # Auth API regression test (record/compare)
│   └── uploads-smoke.mjs       # npm run uploads:smoke (upload feature on the real database)
│
├── docs/
│   ├── openapi.yaml            # API spec (OpenAPI 3.1), shown at /api/docs
│   ├── api.md                  # API details in Vietnamese
│   ├── NOTES.md                # Technical notes for the team
│   └── CHANGELOG.md            # Dated log of important changes
│
├── .env                        # local only, not committed
├── .env.example
├── docker-compose.yml          # local PostgreSQL
├── eslint.config.js
├── prisma.config.js
├── package.json / package-lock.json
└── README.md
```

Test files (`*.test.js`) sit next to the code they test.

### Folder Description

| Folder/File                  | Description                                                        |
| ---------------------------- | ------------------------------------------------------------------ |
| `src/server.js`              | Main entry point, starts the server                                |
| `src/app.js`                 | Creates the Express app: production checks, `trust proxy`, `helmet`, CORS, routes, Swagger UI, error handler |
| `src/config/env.js`          | Reads environment variables                                        |
| `src/common/constants/`      | Shared constants (piano note range, BPM limits, keyboard mapping, auth limits, profile fields, sheet difficulties) |
| `src/common/exceptions/`     | `ApiError` (HTTP status + error code)                              |
| `src/common/middlewares/`    | Authentication, error handler, MIDI upload, image upload           |
| `src/features/<feature>/`    | One folder per feature: routes, controller, schema (validation), service, repository |
| `src/features/workspace/`    | Virtual piano configuration for the Home page (`/api/v1/piano`, `/api/v1/frequencies`) |
| `src/features/sheets/`       | Library, sheet detail, score, likes, views, practice history (`/api/v1/sheets`) |
| `src/features/auth/`         | Register, login, email verification, password reset (`/api/v1/auth`) |
| `src/features/users/`        | Current user, profile and profile images (`/api/v1/users`)         |
| `src/features/uploads/`      | MIDI upload and the MIDI to sheet engine (`midiToSheet.js`), shared with the seed tool |
| `src/data/sheets/`           | Sample sheet source data (MIDI, catalog, note JSON) loaded by `npm run db:seed` |
| `src/lib/prisma.js`          | Shared Prisma client (connects through the `pg` driver adapter)    |
| `src/lib/fileStorage.js`     | Saves original MIDI files of uploaded sheets (`FILE_STORAGE`, now PostgreSQL table `sheet_files`) |
| `src/lib/mailer.js`          | Sends email: Resend if `RESEND_API_KEY`, else SMTP if `SMTP_HOST`, else prints to the console |
| `src/lib/openapi.js`         | Loads `docs/openapi.yaml` for Swagger UI                           |
| `prisma/schema.prisma`       | Database models                                                    |
| `prisma/migrations/`         | Migration history (one migration per schema change)                |
| `prisma.config.js`           | Prisma CLI config (schema path, migrations path, `DATABASE_URL`)   |
| `docs/openapi.yaml`          | API spec; keep it in sync with the routes (checked by `npm test`)  |
| `.github/workflows/ci.yml`   | GitHub Actions CI                                                  |
| `.env` / `.env.example`      | Environment variables (local only) / template                      |
| `docker-compose.yml`         | Local PostgreSQL container                                         |

---

# 3. Requirements

Before running the project, make sure you have:

* Node.js 24 (the version used by CI and Railway; Prisma 7 needs 20.19+, 22.12+ or 24+)
* npm
* Git
* Docker Desktop (runs the local PostgreSQL database)

Check your versions:

```bash
node -v
npm -v
git --version
docker compose version
```

---

# 4. Clone the Repository

Clone the repository:

```bash
git clone https://github.com/irvine-qn/Interactive-piano-website-Backend.git
```

Move into the backend directory:

```bash
cd Interactive-piano-website-Backend
```

---

# 5. Install Dependencies

After cloning the project, run:

```bash
npm install
```

This will read `package.json` and `package-lock.json` and automatically create:

```text
node_modules/
```

You do **not** need to clone or manually create `node_modules`.

---

# 6. Environment Variables

Copy `.env.example` to `.env` in the root directory:

```bash
cp .env.example .env
```

```env
PORT=5000

POSTGRES_USER=fiano
POSTGRES_PASSWORD=fiano
POSTGRES_DB=fiano
POSTGRES_PORT=5432

DATABASE_URL=postgresql://fiano:fiano@localhost:5432/fiano?schema=public

JWT_SECRET=change-me-to-a-long-random-string
JWT_EXPIRES_IN=7d

FILE_STORAGE=postgres

APP_URL=http://localhost:5173

CORS_ORIGIN=
TRUST_PROXY=0

RESEND_API_KEY=
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
MAIL_FROM=Fiano <no-reply@fiano.local>
```

> Do not commit `.env` to GitHub because it may contain sensitive information. Set `JWT_SECRET` to your own long random string (it signs login tokens).

`FILE_STORAGE` chooses where original MIDI files of uploaded sheets are stored (`src/lib/fileStorage.js`). Only `postgres` (table `sheet_files`) exists for now, also in production; moving MIDI files and profile images to Cloudinary is planned.

`APP_URL` is the Frontend address used in email links.

Email is sent through `src/lib/mailer.js`, which picks the first option that is configured:

1. `RESEND_API_KEY`: the [Resend](https://resend.com) HTTP API. Used in production because Railway's Hobby plan blocks SMTP. `MAIL_FROM` must use a domain verified on Resend, for example `Fiano <no-reply@fiano.date>`.
2. `SMTP_HOST` (+ `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`): Nodemailer over SMTP. For Gmail use `smtp.gmail.com`, port `587` and an **App Password** (needs 2-Step Verification), not your normal password.
3. Neither: the email (with its link) is printed to the server console instead of being sent. Leave both empty locally.

`CORS_ORIGIN` lists the Frontend origins allowed to call the API from a browser, separated by commas (for example `https://fiano.date,https://www.fiano.date`). Leave it empty locally to allow any origin, so opening the Frontend by LAN IP on a phone still works.

`TRUST_PROXY` is the number of proxies in front of the server. Keep `0` locally. Behind Railway set `1`, otherwise the auth rate limit sees every user as the proxy's IP and blocks everyone together.

With `NODE_ENV=production` the server refuses to start when `CORS_ORIGIN` is empty or when neither `RESEND_API_KEY` nor `SMTP_HOST` is set.

If port `5432` is already used by another PostgreSQL on your machine, change `POSTGRES_PORT` and the port inside `DATABASE_URL` to the same free port (for example `5433`).

## 6.1 Start the Database

Open Docker Desktop, then run from the backend directory:

```bash
docker compose up -d
```

Check that the container is healthy:

```bash
docker compose ps
```

The `fiano-postgres` container should show `healthy`. Data is kept in the Docker volume `fiano-pgdata`.

| Command | Purpose |
| --- | --- |
| `docker compose up -d` | Start PostgreSQL in the background |
| `docker compose stop` | Stop it (data is kept) |
| `docker compose down` | Remove the container (data is kept in the volume) |
| `docker compose down -v` | Remove the container **and delete all data** |

## 6.2 Prisma

`npm install` runs `prisma generate` automatically (`postinstall`), so the Prisma Client is ready after installing.

After the database is running, apply all migrations and load the sample sheets:

```bash
npm run db:migrate
npm run db:seed
```

| Command | Purpose |
| --- | --- |
| `npm run db:migrate` | Apply migrations, then regenerate the Prisma Client automatically (`postdb:migrate`). After editing `schema.prisma`, create a new one with `npm run db:migrate -- --name <change_name>` |
| `npm run db:deploy` | Apply pending migrations **without** drift checks (and regenerate the client). Use it once on an existing database, see 6.3 |
| `npm run db:seed` | Load the sheets listed in `src/data/sheets/catalog.json` into the database. Safe to run again: existing sheets are updated, `views`/`likes` are kept |
| `npm run db:generate` | Regenerate the Prisma Client after pulling schema changes |
| `npm run db:studio` | Open Prisma Studio in the browser to view/edit data |

> `npx prisma migrate reset` drops all data and re-applies migrations, but **Prisma 7 does not run the seed automatically** (older versions did). Run `npm run db:seed` again afterwards.

### Adding a new sample sheet

1. Put the `.mid` file in `src/data/sheets/midi/`.
2. Check its tracks: `node scripts/midi-to-sheet.mjs src/data/sheets/midi/<file>.mid --inspect`.
3. Add an entry to `src/data/sheets/catalog.json` (with the piano `tracks` to use).
4. Run `npm run sheets:build`, then `npm run db:seed`. The seed skips (with a warning) an id that already belongs to a sheet uploaded by a user: pick another id.

Use the shared client in code:

```js
const prisma = require("../../lib/prisma");
```

All tables (`sheets`, `users`, …) are created **only by Prisma migrations**. Do not create tables with SQL at server startup.

## 6.3 Updating an Existing Database After Pulling

The `users` table used to be created by the server at startup (raw SQL). It is now owned by the migration `20261104095754_add_users`. If your local database was created before that change, `npm run db:migrate` reports **"Drift detected … We need to reset the public schema … All data will be lost"**.

> ⚠️ **Never answer `y` to that prompt.** Pick the case that matches your database instead (all keep your data):

| Your local database | Commands (run once) |
| --- | --- |
| New / empty | `npm run db:migrate` then `npm run db:seed` |
| Has `sheets` (Prisma) **and** `users` (created by the old server) | `npm run db:deploy` |
| Has only `users` (never ran Prisma) | `npx prisma migrate resolve --applied 20261104095754_add_users`, then `npm run db:deploy`, then `npm run db:seed` |

Check with `npx prisma migrate status` → `Database schema is up to date!`. After that, `npm run db:migrate` works normally again.

If `migrate status` lists a pending migration older than one already applied (this can happen after merging branches), run `npm run db:deploy`.

---

# 7. Run the Backend

Make sure PostgreSQL is running and the database is migrated and seeded (sections 6.1 and 6.2). Then start the development server:

```bash
npm run dev
```

`npm run dev` restarts the server automatically when the code changes. `npm start` does not, so after pulling or editing code you must stop it (`Ctrl+C`) and start it again.

The server should run at:

```text
http://localhost:5000
```

You should see:

```text
Server is running on http://localhost:5000
```

---

# 8. Test the Backend

Open the following URL in your browser:

```text
http://localhost:5000
```

Expected response:

```json
{
  "message": "Piano Backend is running!"
}
```

Automated tests:

```bash
npm test               # unit and HTTP tests, no database needed (82 tests; also run by CI on every PR)
npm run lint           # ESLint
npm run uploads:smoke  # upload feature against the real database (creates and removes temporary users and sheets)
```

API docs while the server runs: `http://localhost:5000/api/docs`.

---

# 9. Available API

**Interactive docs (Swagger UI):** `https://api.fiano.date/api/docs` (local: `http://localhost:5000/api/docs`). The OpenAPI 3.1 file is [`docs/openapi.yaml`](docs/openapi.yaml), also served as JSON at `/api/docs/openapi.json`. Click **Authorize** and paste the `accessToken` from register/login to try protected endpoints. Detailed Vietnamese notes: [`docs/api.md`](docs/api.md).

## Health Check

### GET `/`

Check whether the backend is running.

**Request:**

```http
GET /
```

**Response:**

```json
{
  "message": "Piano Backend is running!"
}
```

## Piano Frequencies

### GET `/api/v1/frequencies`

Returns the note frequencies shown on the piano: from `C1` through `C7`, including sharp notes. Each value is in Hz and rounded to one decimal place. The response contains only these notes.

**Request:**

```http
GET /api/v1/frequencies
```

**Example response:**

```json
{
  "C1": 32.7,
  "C#1": 34.6,
  "D1": 36.7,
  "D#1": 38.9,
  "E1": 41.2
}
```

## Virtual Piano Configuration

### GET `/api/v1/piano`

Returns the note range, keyboard mapping, note frequencies, and metronome BPM limits used by the Home virtual piano.

**Response:**

```json
{
  "minBpm": 30,
  "maxBpm": 240,
  "defaultBpm": 120,
  "minMidiNote": 24,
  "maxMidiNote": 96,
  "notes": [
    {
      "midi": 24,
      "name": "C1",
      "frequency": 32.7,
      "keyboardKey": "1"
    }
  ]
}
```

Notes without a computer-keyboard mapping have `"keyboardKey": null`. The existing `/api/v1/frequencies` response remains unchanged.

## Sheets (Sheet Library & Workspace pages)

Only `PUBLIC` sheets are listed and counted in tags. A `PRIVATE` sheet (uploaded by a user) can only be opened by its uploader: everyone else gets `404 SHEET_NOT_FOUND`. Send the token on `GET /sheets/:id`, `/score` and `POST /view` so the uploader can open it.

Feature: `src/features/sheets/` (routes → controller → service → repository). Sheet data is read from the PostgreSQL table `sheets` through Prisma (`sheets.repository.js`). Run `npm run db:seed` first to load the sample sheets.

### GET `/api/v1/sheets`

List sheets (without `notes`).

| Query | Values | Default |
| --- | --- | --- |
| `q` | Search in title and composer (case-insensitive, `%` and `_` are matched literally) | – |
| `difficulty` | `EASY` \| `MEDIUM` \| `HARD` \| `EXPERT` | – |
| `tag` | Exact tag name, case-sensitive (e.g. `Pop`, `Contemporary Classical`) | – |
| `sort` | `popular` (most views) \| `likes` (most likes) \| `newest` \| `title` (A→Z) | `popular` |
| `page` | Positive integer | `1` |
| `pageSize` | Positive integer, max 50 | `8` |

Filters can be combined, e.g. `/api/v1/sheets?tag=Classical&difficulty=EASY&sort=likes`.

```json
{
  "data": [
    {
      "id": "fur-elise",
      "title": "Für Elise",
      "subtitle": null,
      "composer": "Ludwig van Beethoven",
      "difficulty": "EASY",
      "tags": ["Classical"],
      "bpm": 120,
      "timeSignature": [3, 4],
      "keySignature": "C major",
      "durationSec": 33,
      "noteCount": 104,
      "views": 152300,
      "likes": 34100,
      "coverColor": "yellow",
      "createdAt": "2026-10-28T01:00:00.000Z"
    }
  ],
  "meta": { "page": 1, "pageSize": 8, "total": 9, "totalPages": 2 }
}
```

`subtitle` and `keySignature` can be `null`. `coverColor` is one of `yellow`, `pink`, `mint`, `lavender`.

### GET `/api/v1/sheets/tags`

All tags with the number of sheets using each one, most used first (then A→Z). Use `name` as the `tag` query of `GET /api/v1/sheets`.

```json
{
  "data": [
    { "name": "Contemporary Classical", "count": 3 },
    { "name": "Classical", "count": 2 },
    { "name": "Pop", "count": 2 }
  ]
}
```

### GET `/api/v1/sheets/:id`

Same fields as above plus `notes`, sorted by `time` (seconds): `{ midi, name, time, duration, velocity, hand }` where `hand` is `left` or `right`.

`GET /api/v1/sheets/:id` also returns `chords`: `[{ "index": 0, "time": 1, "octaves": { "left": 3, "right": 4 }, "notes": [{ "name": "E5", "hand": "right", "midi": 76, "duration": 0.236, "velocity": 0.5, "required": true }] }]`. Notes that start within 30 ms form one chord. `octaves` positions each hand's key zone from `GET /api/v1/piano` (`practiceKeys`). At most 4 notes per chord are `required`; Play mode sounds the others automatically. `shortcut` is the computer key for a required note. `zoneMoves` is how many octaves each zone moves from the previous chord.

### GET `/api/v1/sheets/:id/score`

Converts the sheet notes into staff positions, computed from each note's MIDI number by `sheets.score.js`. The result is not stored.

```json
{
  "beats": 3,
  "beatUnit": 4,
  "slotsPerMeasure": 12,
  "measureSeconds": 1.5,
  "measures": [
    {
      "index": 0,
      "treble": [
        {
          "slot": 8,
          "length": 2,
          "duration": "8",
          "isRest": false,
          "notes": [{ "midi": 76, "name": "E5", "key": "e/5", "accidental": null, "staffStep": 3 }]
        }
      ],
      "bass": []
    }
  ]
}
```

`slot` and `length` are counted in sixteenth notes. `staffStep` is the distance from the middle line of the staff, in lines and spaces.

### POST `/api/v1/sheets/:id/like`

Requires `Authorization: Bearer <token>`. Likes the sheet, or removes the like if the user already liked it.

```json
{ "liked": true, "likes": 1 }
```

Returns `401 UNAUTHORIZED` without a valid token and `404 SHEET_NOT_FOUND` if the sheet does not exist. `GET /api/v1/sheets` and `GET /api/v1/sheets/:id` also return `likedByMe`.

### POST `/api/v1/sheets/:id/view`

Add one view to a sheet (token optional, needed only for the uploader's own `PRIVATE` sheet; no request body). The increment is atomic, so concurrent requests are all counted. Returns the new total:

```json
{ "views": 45201 }
```

Returns `404 SHEET_NOT_FOUND` if the sheet does not exist. The Workspace page calls this once when a sheet is opened.

### Other sheet and user endpoints

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/v1/sheets/liked` | Required | Sheets the user liked (same query and shape as `GET /sheets`) |
| GET | `/api/v1/sheets/practice-history` | Required | The user's practice sessions, newest first (`page`, `pageSize`) |
| POST | `/api/v1/sheets/:id/practice-sessions` | Required | Save one session `{ noteCount, durationSec }` (fewer than 5 notes are not saved) |
| GET | `/api/v1/users/me` | Required | Current user |
| PUT | `/api/v1/users/profile` | Required | Update display name, bio, city, country, Instagram, level, favourites |

Request and response details for every endpoint: Swagger UI (`/api/docs`) or [`docs/api.md`](docs/api.md).

## Auth

Feature: `src/features/auth/` (routes → controller → schema → service) and `src/features/users/users.repository.js` (Prisma, table `users`). Passwords are hashed with bcrypt (10 rounds); responses never contain the hash. Tokens are JWT signed with `JWT_SECRET`, valid for `JWT_EXPIRES_IN` (default `7d`), payload `{ sub: userId, username, role }`.

Send the token on protected requests:

```http
Authorization: Bearer <accessToken>
```

### POST `/api/v1/auth/register`

```json
{ "displayName": "Minh Quan", "username": "quanpianist", "email": "quan@example.com", "password": "Password1" }
```

| Field | Rules |
| --- | --- |
| `displayName` | Required, max 100 characters (trimmed) |
| `username` | Required, lowercase letters and digits only, max 50 |
| `email` | Required, valid email, max 255, stored in lowercase |
| `password` | At least 8 characters, 1 uppercase letter and 1 digit |

Response `201`:

```json
{
  "accessToken": "<jwt>",
  "user": {
    "id": 1,
    "username": "quanpianist",
    "email": "quan@example.com",
    "displayName": "Minh Quan",
    "role": "user",
    "isVerified": false,
    "createdAt": "2026-11-04T09:33:41.615Z",
    "...": "profile fields (bio, city, level, avatarUrl...), see Swagger"
  }
}
```

Errors: `409 USERNAME_TAKEN`, `409 EMAIL_TAKEN`, `422 VALIDATION_FAILED` (message says which field).

### POST `/api/v1/auth/login`

```json
{ "identifier": "quanpianist", "password": "Password1" }
```

`identifier` is the username **or** the email (case-insensitive). Response `200` has the same shape as register. Wrong username/email or password: `401 INVALID_CREDENTIALS` (same message for both, so the API does not reveal which accounts exist).

### Email verification and password reset

All `/auth/*` routes are rate limited to 20 requests per 15 minutes per IP (`429 TOO_MANY_REQUESTS`). Tokens are random, single use and stored only as a SHA-256 hash (table `auth_tokens`). Email links point to the Frontend pages `/verify-email` and `/reset-password`.

| Method | Path | Auth | Body | Notes |
| --- | --- | --- | --- | --- |
| POST | `/api/v1/auth/forgot-password` | No | `{ email }` | Only for verified accounts (`403 EMAIL_NOT_VERIFIED` otherwise). Unknown email still returns `200`. Link valid 30 minutes |
| POST | `/api/v1/auth/reset-password` | No | `{ token, password }` | Same password rules as register. `400 INVALID_TOKEN` if used or expired |
| POST | `/api/v1/auth/verify-email` | No | `{ token }` | Sets `isVerified`. Link valid 24 hours |
| POST | `/api/v1/auth/verify-email/resend` | Yes | none | `409 ALREADY_VERIFIED` if already verified |

Register sends the verification email automatically. Full details: [`docs/api.md`](docs/api.md).

### Regression test

After changing Auth code, compare responses with a baseline taken before the change (creates a few test accounts in the current database, dev only):

```bash
node scripts/auth-regression.mjs --record  baseline.json   # before the change
node scripts/auth-regression.mjs --compare baseline.json   # after the change
```

Options: `--base http://localhost:5000`, `--existing <username>:<password>` (also check an account that already exists).

## Profile images

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| PUT | `/api/v1/users/profile/images/:kind` | Required | Upload `avatar` or `background` (multipart field `file`, up to 5 MB) |
| DELETE | `/api/v1/users/profile/images/:kind` | Required | Remove the image |
| GET | `/api/v1/users/:id/images/:kind` | None | Read the image (`image/webp`) |

Images are stored in PostgreSQL for now (`user_images`). Details: [`docs/api.md`](docs/api.md).

## Uploads

Feature: `src/features/uploads/` (routes → controller → schema → service). The MIDI engine is `midiToSheet.js`, file upload is handled by `src/common/middlewares/upload.middleware.js` (multer). Full request/response details: [`docs/api.md`](docs/api.md#uploads).

### POST `/api/v1/uploads/midi/analyze`

Requires a token. Send `multipart/form-data` with `file` (a `.mid`/`.midi` file, at most 1 MB) and optionally `tracks` (for example `0,1`). Reads the file and returns the tracks with a suggested selection, a suggested title (from the file name), a suggested difficulty, BPM, time and key signature, duration, note count and warnings. **Nothing is saved**: call it again with `tracks` when the user changes the selection.

### POST `/api/v1/sheets`

Requires a token. Creates a sheet from a MIDI file: send `file` again with `title`, `difficulty` and optionally `composer`, `tags` (up to 3), `coverColor`, `visibility` (`PRIVATE` by default) and `tracks`. The sheet and the original file are saved in one transaction, the id is built from the title (`fur-elise`, `fur-elise-2`...). Returns `201` with the sheet summary. Invalid fields return `422 VALIDATION_FAILED` with `details.field`.

### PATCH / DELETE `/api/v1/sheets/:id`

Requires a token, only for the uploader (anyone else, and sample sheets, get `404 SHEET_NOT_FOUND`). `PATCH` takes JSON with any of `title`, `composer`, `difficulty`, `tags`, `coverColor`, `visibility` and returns the updated sheet; notes, file and id never change. `DELETE` removes the sheet, its original file and its likes, and returns `204`.

### GET `/api/v1/users/me/sheets` and `/api/v1/users/:id/sheets`

Sheets uploaded by a user, newest first, same query and `{ data, meta }` shape as `GET /api/v1/sheets`. `/users/me/sheets` requires a token and returns all my sheets (`PUBLIC` and `PRIVATE`). `/users/:id/sheets` returns only `PUBLIC` sheets of that user (`404 USER_NOT_FOUND` if the user does not exist).

### Errors

All errors use `{ "error": { "code", "message", "details?" } }`:

| Status | Code | When |
| --- | --- | --- |
| 400 | `INVALID_JSON` | Request body is not valid JSON |
| 400 | `FILE_REQUIRED` / `UNEXPECTED_FILE` / `INVALID_UPLOAD` | Upload without a file, with several files or a wrong field name, or a broken multipart request |
| 400 | `INVALID_TOKEN` | Email verification / password reset link is wrong, used or expired |
| 401 | `UNAUTHORIZED` | Missing or invalid token on a protected route |
| 401 | `INVALID_CREDENTIALS` | Login with a wrong username/email or password |
| 403 | `EMAIL_NOT_VERIFIED` | Forgot password for an account whose email is not verified |
| 404 | `SHEET_NOT_FOUND` | Sheet id does not exist, or it is another user's `PRIVATE` sheet |
| 404 | `USER_NOT_FOUND` | User id does not exist (`/users/:id/sheets`, `/auth/verify-email/resend`) |
| 404 | `IMAGE_NOT_FOUND` | No such profile image, or `kind` is not `avatar` / `background` |
| 404 | `NOT_FOUND` | Route does not exist (also wrong HTTP method) |
| 409 | `USERNAME_TAKEN` / `EMAIL_TAKEN` | Register with an existing username / email |
| 409 | `ALREADY_VERIFIED` | Resend verification for an already verified email |
| 409 | `SHEET_ID_TAKEN` | Could not pick a free id for a new sheet (many uploads with the same title at once), retry |
| 413 | `FILE_TOO_LARGE` | MIDI larger than 1 MB, image larger than 5 MB |
| 415 | `UNSUPPORTED_FILE` / `UNSUPPORTED_IMAGE` | Uploaded file is not a MIDI file / not a readable image |
| 422 | `VALIDATION_FAILED` | Invalid query parameter or request body |
| 422 | `INVALID_MIDI` / `INVALID_TRACKS` / `NO_NOTES` / `MIDI_TOO_LARGE` | Damaged MIDI file, wrong track selection, no playable notes, more than 20 000 notes or 20 minutes |
| 429 | `TOO_MANY_REQUESTS` | More than 20 requests in 15 minutes from one IP on an `/auth/*` route |
| 500 | `INTERNAL_ERROR` | Unexpected server error (e.g. database is down) |

---

# 10. Development Workflow

Branches: `develop` is the working branch, `main` is production (**every merge into `main` is deployed automatically**, see section 16).

Before starting work:

```bash
git checkout develop
git pull origin develop
```

Create a new branch from `develop`:

```bash
git checkout -b your-feature-name
```

After making changes (run `npm run lint` and `npm test` first):

```bash
git add .
git commit -m "feat(scope): short description"
git push -u origin your-feature-name
```

Then create a Pull Request into `develop`. GitHub Actions runs lint and tests on the PR; merge only when the check is green. To release, open a Pull Request from `develop` into `main`.

Commit messages follow Conventional Commits (`feat`, `fix`, `docs`, `test`, `ci`, `chore`, `refactor`), in English.

---

# 11. Important Git Rules

Do **not** commit:

```text
node_modules/
.env
```

These files are already included in `.gitignore`.

The following files should be committed:

```text
package.json
package-lock.json
src/
scripts/
prisma/              (schema, migrations, seed)
docs/                (openapi.yaml, api.md, NOTES.md, CHANGELOG.md)
.github/workflows/   (CI)
prisma.config.js
eslint.config.js
docker-compose.yml
.env.example
README.md
.gitignore
```

Production secrets (`DATABASE_URL`, `JWT_SECRET`, `RESEND_API_KEY`) live only on the Railway dashboard, never in Git.

---

# 12. Current Development Status

### Backend

* [x] Express.js setup
* [x] CORS setup
* [x] Environment variables
* [x] Basic API endpoint
* [x] PostgreSQL via Docker (local dev)
* [x] Prisma ORM connection
* [x] Music sheet database (`sheets` table + sample seed)
* [x] Sheet Library API (list, search/filter/sort, tags, detail, view count)
* [x] User model (Prisma, migration `add_users`)
* [x] Register API
* [x] Login API
* [x] JWT authentication (token issued on register/login)
* [x] Email verification and password reset (Resend in production)
* [x] Rate limit on `/auth/*`
* [x] Music sheet upload (MIDI): analyze, create, private / public, my uploads, edit, delete
* [x] Likes (shown as "Saved collections" on the profile), views, practice history
* [x] User profile and profile images
* [x] Security headers (`helmet`), CORS allow-list for production
* [x] API docs: OpenAPI 3.1 + Swagger UI (`/api/docs`)
* [x] CI (GitHub Actions) and automatic deploy to Railway (Neon database)
* [ ] Admin role and moderation (`role` is stored in `users` and in the JWT but never checked; removing spam today means editing the database directly)
* [ ] Store uploaded files on a cloud service (Cloudinary planned for profile images and MIDI files; files are in PostgreSQL for now)
* [ ] Upload quota per account (WBS AU-04)
* [ ] Separate saved collections / playlists (only likes exist)
* [ ] Google login, change password, refresh tokens

### Frontend

The frontend will communicate with the backend through REST APIs.

Example:

```text
React Frontend
      │
      │ HTTP Request
      ↓
Express Backend
      │
      ↓
PostgreSQL
```

---

# 13. API Development Convention

API endpoints should follow this structure:

```text
/api/v1/<resource>
```

Examples:

```text
/api/v1/auth
/api/v1/users
/api/v1/sheets
```

Example endpoints:

```text
POST   /api/v1/auth/register
POST   /api/v1/auth/login
POST   /api/v1/auth/forgot-password
POST   /api/v1/auth/reset-password
POST   /api/v1/auth/verify-email
POST   /api/v1/auth/verify-email/resend

GET    /api/v1/users/me

GET    /api/v1/sheets
POST   /api/v1/sheets
GET    /api/v1/sheets/:id
DELETE /api/v1/sheets/:id
```

---

# 14. Team Notes

Before modifying an existing API:

1. Check the current route in `src/features/<feature>/<feature>.routes.js`.
2. Check the controller in `src/features/<feature>/<feature>.controller.js`.
3. Check the service and model in the same feature folder.
4. Make sure your changes do not break existing APIs.
5. Test the API before creating a Pull Request.

If you add a new API, update [`docs/openapi.yaml`](docs/openapi.yaml) (Swagger), [`docs/api.md`](docs/api.md) and the **Available API** section of this README. `npm test` fails when a route in the code is missing from `docs/openapi.yaml` or its auth level differs (`src/lib/openapi.test.js`).

Technical notes (big changes such as Auth moving from raw `pg` to Prisma, conventions, common local errors) are in [`docs/NOTES.md`](docs/NOTES.md), and the dated change log is in [`docs/CHANGELOG.md`](docs/CHANGELOG.md). Add an entry there when a change affects the rest of the team.

---

# 15. Useful Commands

Run locally for the first time (Docker Desktop must be running):

```bash
npm install
cp .env.example .env
docker compose up -d
npm run db:migrate
npm run db:seed
npm run dev
```

Run locally on later days:

```bash
docker compose up -d
npm run dev
```

After pulling new code:

```bash
npm install
npm run db:deploy
npm run dev
```

Install dependencies:

```bash
npm install
```

Start server:

```bash
npm run dev                 # restarts automatically when code changes
npm start                   # no automatic restart
```

Database and data:

```bash
docker compose up -d        # start PostgreSQL
npm run db:migrate          # apply migrations (+ regenerate Prisma Client)
npm run db:deploy           # apply migrations without drift checks (existing DB, see 6.3)
npm run db:seed             # load sample sheets
npm run db:studio           # browse data in the browser
npm run sheets:build        # regenerate sheet JSON from MIDI (src/data/sheets/catalog.json)
```

Tests and checks:

```bash
npm test                    # unit and HTTP tests (no database)
npm run lint                # ESLint
npm run uploads:smoke       # upload feature against the real database
```

API docs: `http://localhost:5000/api/docs` (local), `https://api.fiano.date/api/docs` (production).

---

# 16. Deployment and CI/CD

| Part | Where | Notes |
| --- | --- | --- |
| API | Railway (Hobby plan, region Singapore), domain `api.fiano.date` | Node 24 (`RAILPACK_NODE_VERSION=24`), start `npm start`, health check `GET /` |
| Database | Neon (Free plan, PostgreSQL 16, Singapore) | Railway uses the **direct** (non-pooler) connection string |
| Email | Resend, sender `no-reply@fiano.date` | Railway Hobby blocks SMTP |
| Frontend | Cloudflare Workers, `fiano.date` | Separate repository |

**CI:** `.github/workflows/ci.yml` runs `npm ci`, `npm run lint` and `npm test` on every Pull Request and on pushes to `develop` / `main`.

**CD:** Railway redeploys automatically on every push to `main`. Before starting the new version it runs `npm run db:deploy` (Prisma migrations on Neon); if a migration fails, or the health check fails, the old version keeps running.

**Production variables** (set on the Railway dashboard): `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `FILE_STORAGE`, `APP_URL=https://fiano.date`, `CORS_ORIGIN` (Frontend domains), `TRUST_PROXY=1`, `RESEND_API_KEY`, `MAIL_FROM`. Railway sets `NODE_ENV=production`, so missing `CORS_ORIGIN` or mail settings stop the server at startup.

Cautions for production (migrations, Neon limits, test scripts) are in [`docs/NOTES.md`](docs/NOTES.md) §5.
