# Sweety – Blood Glucose Tracker

Sweety is a small web app where a diabetes patient can record up to 4 blood glucose readings a day and look at daily and monthly reports.

- **Backend:** Node.js, Express, PostgreSQL (`pg`, plain SQL), Redis (ioredis) and BullMQ
- **AI:** retrieval-augmented assistant over a source-cited knowledge base, any OpenAI-compatible model (OpenAI, Groq, local Ollama…), optional
- **Frontend:** React (Vite), React Router, Recharts
- **Auth:** bcrypt password hashing + JWT
- **Tests:** Jest + Supertest (API), Vitest + React Testing Library (client)

![Reports page](docs/screenshots/05-reports.png)

## Features

**Required**

- Sign up and log in (passwords hashed with bcrypt, never stored in plain text)
- Each user only sees and changes their own readings
- Add, view, edit and delete readings (date, time slot, value in mg/dl)
- The 4 time slots: Morning (fasting), After breakfast, After lunch, After dinner
- Validation with clear messages, checked on both the client and the server:

  | Rule | Message |
  | --- | --- |
  | Value is required | Please enter a glucose value. |
  | Whole number between 40 and 600 | Value must be between 40 and 600 mg/dl. (decimals: "Value must be a whole number.") |
  | One reading per slot per day | You already have an After lunch reading for this date. |
  | Maximum 4 readings per day | You can add only 4 readings per day. |
  | Date cannot be in the future | Date cannot be in the future. |

- Reports with highest, lowest, average (1 decimal) and number of readings, plus a friendly empty state:
  - **Daily** – the selected date, also lists each reading with its slot
  - **Month-to-date** – 1st of the month to the selected date
  - **Monthly** – the whole previous month

**Bonus (all done)**

- Pagination on `GET /api/readings?page=1&limit=20` (and a day-based version for the logbook)
- Line chart of the month's readings (one line per slot, or the daily average)
- `docker-compose.yml` that starts PostgreSQL, Redis, the API, the reminder worker and the client
- Frontend tests with React Testing Library (reading form, routing, sign up, Today panel)
- **Redis caching of reports**, cleared when a reading changes – see below
- **BullMQ background job**: a daily reminder log for patients with fewer than 4 readings – see below
- **Doctor role** – see below

**Extra: AI assistant, insights and doctor alerts** – see [AI features](#ai-features)

### Report caching (Redis)

- Every report response (daily, month-to-date, monthly, chart data) is cached in Redis per user, report type and date. Doctors viewing a patient's report use the same cache entry.
- When a patient adds, edits or deletes a reading, **all** of that patient's cached reports are removed at once (each user's cache keys are tracked in a Redis set), so a report is never stale. Entries also expire after `REPORT_CACHE_TTL_SECONDS` as a safety net.
- Responses carry an `X-Cache: HIT | MISS | OFF` header, which makes it easy to see the cache working.
- Redis is optional. Without `REDIS_URL`, or if Redis goes down, the API answers from the database (`X-Cache: OFF`) instead of failing; commands fail fast instead of queueing while Redis is unreachable.

### Daily reminder job (BullMQ)

- A separate worker process (`npm run worker`) registers a repeating BullMQ job that runs every day at `REMINDER_CRON` (default `0 20 * * *` = 20:00) in `APP_TIMEZONE`. Restarting the worker never creates a second schedule.
- The job finds every patient with fewer than 4 readings that day and writes one row per patient to `reminder_logs` (date, how many readings, which slots are missing, and a message), e.g. *"Ravi, you have 2 of 4 readings for 8 Dec 2026. Missing: After breakfast, After dinner."* Running it twice for the same day updates the row instead of duplicating it. Doctors are never reminded.
- Patients see their latest reminder at the bottom of the Today panel; the full history is at `GET /api/reminders`.
- To run the job immediately instead of waiting for the evening: `npm run reminders:run` (today) or `npm run reminders:run -- 2026-12-09` (a given date). It waits for the worker and prints the result.
- The seed script also writes a week of reminder history, so the feature is visible straight away.

### AI features

#### 1. Assistant that only answers from verified sources (RAG)

Patients (and doctors) can ask questions in plain language – *"What should I do if my sugar is low?"*, *"Why are my morning readings high?"*, *"Can I drink beer?"* – on the **Assistant** page.

- **Knowledge base:** 34 short passages in `server/src/ai/knowledgeBase.js`, written in our own words from 30 official pages by the **CDC, NIH (NIDDK), American Diabetes Association (incl. the Standards of Care 2026), the international time-in-range consensus and WHO**. Every passage links to its source page; all were checked against the live pages on 10 Dec 2026. A test makes sure every entry links to one of these official sites.
- **Retrieval:** BM25 keyword search (local, no service needed) with synonyms ("hypo" → low, "beer" → alcohol…). If `EMBEDDING_MODEL` is set, it also ranks passages by meaning with embeddings and merges both rankings (reciprocal rank fusion). Questions that aren't about health or diabetes don't search at all.
- **Answer:** the model gets only the retrieved passages, numbered, plus a short summary of the patient's own readings, and must cite every fact as `[1]`, `[2]`. Answers are checked: citations to non-existent sources are removed, and an answer with no citations gets one chance to add them – otherwise it is **not shown** and the passages themselves are shown instead. The UI turns citations into links and lists the sources under each answer.
- **Not covered = says so:** if nothing relevant is found, the assistant says it has no verified information and suggests asking the doctor, instead of guessing.
- **Fixed safety rules (no AI involved):** emergency words or a reading below 54 mg/dl in the question show emergency guidance with the local emergency number (`EMERGENCY_NUMBER`, default 112); questions about medicine doses or changes get a clear "I can't advise on medicine doses – ask your doctor" notice.
- **Works without a model:** with `LLM_MODEL` empty (or if the AI service is down), answers are built directly from the matching passages, still with sources.
- **Any OpenAI-compatible provider:** OpenAI, Groq, Together, or a free local model with [Ollama](https://ollama.com) (`LLM_BASE_URL=http://localhost:11434/v1`). No provider SDK – plain `fetch`.

#### 2. Analysis of the patient's readings with lifestyle suggestions

On **Reports** (and for doctors, on each patient's page) a *Personal insights* panel analyses the last 30 days:

| Finding | Rule |
| --- | --- |
| Very low / low readings | any reading below 54 / below 70 mg/dl |
| Very high readings | above 250 mg/dl |
| High after meals | an after-meal slot averages above 180, or half its readings are above 180 |
| High fasting readings | morning average above 130 (ADA before-meal target 80–130) |
| Time in range below goal | under 70% of readings in 70–180 |
| Average rising / coming down | last 7 days vs the 7 days before, ±10% |
| Readings vary a lot | coefficient of variation above 36% |
| Log more regularly | under 2 readings a day, or readings on fewer than half the days |
| On track | none of the above |

The analysis is rule-based (deterministic and testable). Each finding comes with **lifestyle suggestions** (plate method, walking after dinner, breaking up sitting, sleep, alcohol, 15-15 rule, when to talk to the doctor…), and each suggestion cites the official source it comes from. When a model is configured, a short encouraging note summarising the findings is written by the AI (it may only reword the findings, not add advice) and is labelled as AI-written.

#### 3. Immediate help and doctor alerts

- Every saved reading is checked against the consensus thresholds: **below 54 mg/dl (urgent)**, **below 70**, **above 250**, plus patterns – **3+ lows** (urgent) or **3+ readings above 250** within 7 days.
- The patient immediately sees a **help dialog**: the 15-15 rule for lows, emergency steps for very lows, ketone and DKA warning signs for very highs – each with its source – and whether their doctor was notified.
- All of the patient's doctors get the alert **in the app** (an *Alerts* inbox with an unread badge that refreshes every 30 s, alert counts on patient cards, mark as read) and **by email**. Emails are sent by the BullMQ worker with retries when Redis is available, or straight from the API otherwise; without SMTP settings they are logged instead of sent, and every attempt is recorded in `alert_notifications`.
- Each problem is alerted once (a reading edited to the same value doesn't alert again). Only readings for today or yesterday raise alerts, so back-filling an old diary doesn't page the doctor about the past.

> Sweety's assistant and suggestions give general information from public health sources. They are not medical advice, can't diagnose, and never suggest changing medicines.

### Doctor role

- At sign up you choose **Patient** or **Doctor**.
- A patient opens **My doctors** and adds a doctor by the email the doctor signed up with. They can remove the doctor at any time.
- A doctor sees a **My patients** list (patients who added them) and can open each patient's daily, month-to-date and monthly reports and chart.
- Doctors have **read-only** access: they cannot add, edit or delete readings, and they get a 404 for any patient who has not shared with them.
- Patients cannot open doctor pages and doctors cannot open patient pages – this is checked on the server (403), and the client redirects each role to its own home page.

### Design and UX extras

Beyond the required screens, the frontend is built to be pleasant to use every day:

- **Logbook view** – readings are shown one row per day with a column per slot, like a paper glucose diary. Click a value to edit it, or an empty cell to add that exact reading. Paginated by day (`GET /api/readings/days`), so a day is never split across pages.
- **Slot picker** – four cards instead of a dropdown. Each shows whether that slot is already logged for the chosen date, so duplicates and full days are caught *before* the request (the server still enforces every rule).
- **Live hint** – while typing a value, a small "Low / In range / High" tag appears inside the input.
- **Today panel** – shows which of today's 4 slots are done; an empty slot is one click away from being filled in.
- **Undo** – deleting a reading shows a toast with an Undo button instead of a blocking confirm dialog.
- **Reports** – each card leads with the average and a time-in-range bar (% low / in range / high), plus a one-line insight comparing this month with last month. The chart has a shaded 70–180 mg/dl band, lines you can switch on/off, and a daily-average view. A date stepper (‹ ›, Today) makes moving between days quick.
- **Doctor dashboard** – patient cards with 30-day average, % in range and reading count, and a status tag (On track / Watch / Needs attention) so the doctor knows who to look at first.
- **Look and feel** – deep navy and steel-blue-to-aqua palette, Inter with serif italic accents, a floating glass navbar, gradient-edged cards and a soft drifting glow. Dark and light themes (remembered per browser and applied before the first paint, so no flash).
- **Quality details** – loading skeletons, animated figures, responsive layouts (the logbook turns into day cards on phones), visible keyboard focus, a skip link, ARIA labels on custom controls, and no animation for users who prefer reduced motion. Fonts are bundled with the app, so there are no external requests.

## Project structure

```
Sweety/
├── server/                 Express API
│   ├── src/
│   │   ├── ai/             knowledge base, retrieval (BM25 + embeddings), assistant, safety rules, suggestions
│   │   ├── cache/          Redis report cache (and an in-memory store for tests)
│   │   ├── db/             schema.sql, migrate.js, seed.js, pool.js
│   │   ├── jobs/           BullMQ queue for the daily reminder job, and a script to run it now
│   │   ├── middleware/     auth (JWT) and error handling
│   │   ├── routes/         auth, readings, reports, reminders, doctors (patient side), patients (doctor side)
│   │   ├── services/       database queries and business rules
│   │   ├── utils/          validation, date helpers, slots
│   │   └── worker.js       background worker process (npm run worker)
│   └── tests/              Jest + Supertest tests
├── client/                 React app (Vite)
│   └── src/
│       ├── api/            fetch wrapper for the API
│       ├── components/     ReadingForm, SlotPicker, Logbook, ReportCard, MonthChart, InsightsPanel, ImmediateHelp, ...
│       ├── context/        AuthContext (logged-in user), ThemeContext (dark / light)
│       ├── hooks/          useCountUp (animated numbers)
│       ├── pages/          Login, Register, Readings, Reports, Assistant, My doctors, Patients, Patient reports, Alerts
│       └── utils/          slots, dates, client-side validation
├── docker/                 Postgres init script (creates the test database)
├── docs/screenshots/
└── docker-compose.yml
```

## Getting started

### Prerequisites

- Node.js 20 or newer (tested with Node 24 and 26)
- PostgreSQL 14 or newer – installed locally, **or** Docker
- Redis 6 or newer – optional, for report caching and the reminder worker (`brew install redis` / `docker compose up -d redis`)
- An AI model – optional. Any OpenAI-compatible API key, or a free local model: install [Ollama](https://ollama.com), then `ollama pull qwen2.5:7b` and `ollama pull nomic-embed-text`

### 1. Install

```bash
git clone https://github.com/thakuraastha/Sweety.git
cd Sweety
cd server && npm install
cd ../client && npm install
```

### 2. Set up the database

You need two databases: `sweety` for the app and `sweety_test` for the tests.

**Option A – local PostgreSQL**

```bash
createdb sweety
createdb sweety_test
```

**Option B – PostgreSQL in Docker** (creates both databases, user `postgres` / password `postgres`)

```bash
docker compose up -d db
```

Then create the server's `.env` file and fill in your connection strings:

```bash
cd server
cp .env.example .env
```

| Variable | Description |
| --- | --- |
| `PORT` | Port for the API (default 4000) |
| `DATABASE_URL` | Connection string for the main database |
| `TEST_DATABASE_URL` | Connection string for the test database |
| `JWT_SECRET` | Secret used to sign login tokens |
| `JWT_EXPIRES_IN` | How long a login lasts (e.g. `7d`) |
| `CLIENT_ORIGIN` | Frontend URL allowed by CORS |
| `APP_TIMEZONE` | Time zone used to decide what "today" is (e.g. `Asia/Kolkata`) |
| `REDIS_URL` | Redis connection (optional). Empty = no report cache and no reminder worker |
| `TEST_REDIS_URL` | Redis database for the Redis/BullMQ integration tests (skipped if empty) |
| `REPORT_CACHE_TTL_SECONDS` | Maximum time a cached report is kept (default 3600) |
| `REMINDER_CRON` | When the daily reminder job runs, as a cron pattern (default `0 20 * * *`) |
| `LLM_BASE_URL` | OpenAI-compatible API URL, e.g. `https://api.openai.com/v1` or `http://localhost:11434/v1` (Ollama) |
| `LLM_API_KEY` | API key for that service (empty for Ollama) |
| `LLM_MODEL` | Chat model name. Empty = no AI model; the assistant answers from the knowledge base only |
| `EMBEDDING_MODEL` | Optional embedding model (e.g. `nomic-embed-text`) to add meaning-based search |
| `LLM_TIMEOUT_MS` | How long to wait for the AI service (default 30000) |
| `EMERGENCY_NUMBER` | Number shown in emergency guidance (default `112`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Email for doctor alerts. Empty `SMTP_HOST` = emails are logged, not sent |
| `APP_URL` | Web app URL used in alert emails |

Create the tables and add the demo accounts:

```bash
npm run db:migrate
npm run db:seed
```

The seed script creates two patients with readings for the previous month and the current month, and a doctor who can see both of them:

| Role | Email | Password |
| --- | --- | --- |
| Patient | `demo@sweety.app` | `Demo@1234` |
| Patient | `ravi@sweety.app` | `Demo@1234` |
| Doctor | `doctor@sweety.app` | `Doctor@1234` |

Running the seed again resets the demo accounts' data. `npm run db:migrate` is safe to run again too – it also upgrades a database created before the doctor role was added.

### 3. Run the server

```bash
cd server
npm run dev      # restarts on file changes
# or
npm start
```

The API runs on http://localhost:4000 (health check: `GET /api/health`).

> Port 5000 is not used because macOS uses it for AirPlay.

`GET /api/health` also says whether the report cache is on (`"reportCache": "redis"` or `"off"`).

To run the daily reminder job and send doctor alert emails through the queue (needs Redis), start the worker in another terminal:

```bash
cd server
npm run worker            # keeps running and fires the job every day at REMINDER_CRON
npm run reminders:run     # optional: run the job right now and print the result
```

### 4. Run the client

```bash
cd client
cp .env.example .env   # optional, the defaults work for local development
npm run dev
```

Open http://localhost:5173. The Vite dev server forwards `/api` requests to the API on port 4000.

| Variable | Description |
| --- | --- |
| `VITE_API_URL` | Base URL the browser uses for the API (default `/api`) |
| `API_PROXY_TARGET` | Where the dev server forwards `/api` (default `http://localhost:4000`) |

### 5. Run the tests

```bash
cd server && npm test   # needs TEST_DATABASE_URL; tables are created automatically
cd client && npm test
```

- Server: 162 tests – validation rules, report date ranges, auth, readings CRUD, the day-grouped logbook, ownership checks, report numbers and low/in-range/high counts, doctor access (sharing, removing access, unassigned patients, role checks, 30-day summaries), the report cache (hit/miss, cleared on add/edit/delete, per user, shared with doctors, still working when Redis is down) the reminder job (who gets reminded, idempotent re-runs, job processor, API), doctor alerts (thresholds, patterns, once-only, recent-only, inbox, read state, emails), the knowledge base (every entry complete and linked to an official site), retrieval (right passage first, off-topic questions find nothing), the assistant (library answers, emergency and medicine notices, citation checking and repair, model failure fallback, rate limit – against a mock OpenAI-compatible server, never a real AI service) and the readings analysis.
  - 2 of these use a real Redis server (RedisStore and a BullMQ queue + worker end to end). They run when `TEST_REDIS_URL` is set and are skipped otherwise, so `npm test` works without Redis.
- Client: 35 tests – the reading form (required fields, range, decimals, future date, live hint, used slots, early duplicate and 4-per-day checks, server errors, edit, delete and prefill), role-based routing, choosing a role at sign up, the Today panel and reminder note, the assistant chat (cited answers, notices, history, errors), the insights panel, the immediate-help dialog, insights, time-in-range maths, doctor triage, date formatting and chart data.

### Run everything with Docker

```bash
docker compose up --build
docker compose exec server npm run db:seed   # optional demo data
```

- App: http://localhost:8080
- API: http://localhost:4000/api/health
- The `worker` service runs the daily reminder job; trigger it now with `docker compose exec server npm run reminders:run`.

If a port is already in use you can change it, e.g. `DB_PORT=5433 REDIS_PORT=6380 API_PORT=4001 WEB_PORT=8081 docker compose up --build`.

## API

All routes except register and login need an `Authorization: Bearer <token>` header.
`/api/readings`, `/api/reports` and `/api/doctors` are for patients; `/api/patients` is for doctors.

| Method | Route | Description |
| --- | --- | --- |
| POST | `/api/auth/register` | `{ name, email, password, role }` → `{ user, token }` (role: `patient` (default) or `doctor`) |
| POST | `/api/auth/login` | `{ email, password }` → `{ user, token }` |
| GET | `/api/auth/me` | The logged-in user |
| GET | `/api/readings?page=1&limit=20&from=&to=` | List readings (newest first) with pagination |
| GET | `/api/readings/days?page=1&limit=7` | Readings grouped by day (newest first), paginated by day, with each day's average |
| GET | `/api/readings/:id` | One reading |
| POST | `/api/readings` | `{ date: 'YYYY-MM-DD', slot, value }` |
| PUT | `/api/readings/:id` | Update a reading (same body as POST) |
| DELETE | `/api/readings/:id` | Delete a reading |
| GET | `/api/reports/daily?date=YYYY-MM-DD` | Daily stats + that day's readings |
| GET | `/api/reports/month-to-date?date=` | Stats from the 1st of the month to the date |
| GET | `/api/reports/monthly?date=` | Stats for the whole previous month |
| GET | `/api/reports/trend?date=` | Month-to-date readings, used by the chart |
| GET | `/api/doctors` | Patient: doctors who can see my reports |
| POST | `/api/doctors` | Patient: `{ email }` – share my reports with this doctor |
| DELETE | `/api/doctors/:doctorId` | Patient: stop sharing with this doctor |
| GET | `/api/patients` | Doctor: patients who shared with me, with last reading date and a 30-day summary (count, average, readings in range) |
| GET | `/api/patients/:patientId` | Doctor: one assigned patient |
| GET | `/api/patients/:patientId/reports/:type?date=` | Doctor: a patient's report (`daily`, `month-to-date`, `monthly`, `trend`) |
| GET | `/api/reminders` | Patient: entries written by the daily reminder job (newest first) |
| GET | `/api/assistant/status` | Assistant mode (`ai` / `library`), retrieval (`keyword` / `hybrid`), number of sources, suggested questions |
| POST | `/api/assistant/chat` | `{ message, history }` → `{ answer, sources, mode, notice }` (20 per minute per user) |
| GET | `/api/insights?days=30` | Patient: findings and cited lifestyle suggestions from my readings |
| GET | `/api/insights/coach` | Patient: short AI-written note about the findings |
| GET | `/api/patients/:patientId/insights` | Doctor: the same insights for an assigned patient |
| GET | `/api/alerts?unread=true` | Doctor: alerts about my patients, with unread count |
| GET | `/api/alerts/unread-count` | Doctor: number of unread alerts |
| POST | `/api/alerts/:id/read`, `/api/alerts/read-all` | Doctor: mark alerts as read |
| GET | `/api/alerts/mine` | Patient: my recent alerts |

Saving a reading (`POST`/`PUT /api/readings`) also returns `alerts`, `doctorsNotified` and `help` (immediate-help steps with sources) when the reading is risky.

Slot values: `morning_fasting`, `after_breakfast`, `after_lunch`, `after_dinner`.

Report responses include an `X-Cache` header (`HIT`, `MISS` or `OFF`).

Errors are returned as `{ "error": "message", "errors": { "field": "message" } }` with status 400 (validation), 401 (not logged in), 403 (wrong role), 404 (not found / not yours) or 409 (duplicate slot, 4 per day, email taken, doctor already added).

Example report response:

```json
{
  "type": "month-to-date",
  "range": { "from": "2026-10-01", "to": "2026-10-15" },
  "stats": {
    "count": 4,
    "highest": 180,
    "lowest": 100,
    "average": 132.8,
    "ranges": { "low": 0, "inRange": 4, "high": 0 }
  }
}
```

## Screenshots

| | |
| --- | --- |
| Log in ![Login](docs/screenshots/01-login.png) | Readings ![Readings](docs/screenshots/02-readings.png) |
| Value out of range ![Range error](docs/screenshots/03-validation-range.png) | Duplicate slot ![Duplicate slot](docs/screenshots/04-validation-duplicate.png) |
| Reports and chart ![Reports](docs/screenshots/05-reports.png) | Empty state ![Empty state](docs/screenshots/06-empty-state.png) |
| Mobile ![Mobile](docs/screenshots/07-mobile-reports.png) | Choosing a role at sign up ![Sign up](docs/screenshots/08-signup-role.png) |
| Patient: My doctors ![My doctors](docs/screenshots/09-my-doctors.png) | Doctor: My patients ![Patients](docs/screenshots/10-doctor-patients.png) |
| Doctor: a patient's reports ![Patient reports](docs/screenshots/11-doctor-patient-reports.png) | Light theme ![Light theme](docs/screenshots/12-light-theme.png) |
| Mobile logbook ![Mobile logbook](docs/screenshots/13-mobile-logbook.png) | Assistant with cited answer ![Assistant](docs/screenshots/14-assistant.png) |
| Immediate help after a very low reading ![Immediate help](docs/screenshots/15-immediate-help.png) | Personal insights and suggestions ![Insights](docs/screenshots/16-insights.png) |
| Doctor: alerts inbox ![Doctor alerts](docs/screenshots/17-doctor-alerts.png) | |

## Notes

### Assumptions

- **"Today"** is decided on the server using `APP_TIMEZONE` (default `Asia/Kolkata`), so the future date rule does not depend on where the server is hosted. The client also checks against the browser's date for instant feedback, but the server has the final say.
- **Whole numbers only.** A decimal like `120.5` is rejected with "Value must be a whole number." since the spec says whole numbers; out-of-range values use the message from the spec.
- **Max 4 per day vs. duplicate slot.** Because there are exactly 4 slots, the unique constraint on (user, date, slot) already guarantees at most 4 readings a day. The API still checks the count first, so when a day is full the user sees "You can add only 4 readings per day." Otherwise a taken slot shows the duplicate message. The database constraint is the final guard if two requests arrive at the same time.
- **Editing** can change the date, slot and value. The same rules apply, ignoring the reading being edited.
- **Dates are stored as `DATE`** and passed around as `YYYY-MM-DD` strings, so time zones never move a reading to another day.
- **Reports:** the selected date defaults to today. Month-to-date includes the selected date and ignores later readings. Monthly is always the full previous calendar month (January → December of the previous year). The average is rounded to 1 decimal by PostgreSQL (`ROUND(AVG(value), 1)`).
- **Ownership:** asking for, editing or deleting another user's reading returns 404, so the API does not reveal that the reading exists.
- **Accounts:** emails are stored in lowercase so `Asha@x.com` and `asha@x.com` are the same account. Passwords must be at least 8 characters. Login errors don't say whether the email or the password was wrong.
- I used `bcryptjs`, a pure JavaScript version of bcrypt. It produces the same bcrypt hashes but doesn't need native build tools, which makes installing easier on any machine.
- **Doctor access is given by the patient.** The patient adds the doctor by email, rather than a doctor adding patients, so nobody can see a patient's data without the patient's consent. The doctor must already have a doctor account. A patient can share with several doctors and a doctor can have many patients.
- **Doctors are read-only** and can only see reports (not edit readings). The role is chosen at sign up and can't be changed later. The role is stored in the login token, so if a user's role were changed in the database they would need to log in again.
- **Low / in range / high** use 70 and 180 mg/dl as cut-offs (70 and 180 count as in range). The insight compares the month-to-date average with the previous month's average.
- **AI answers are only as good as the library.** The assistant deliberately says "I don't know" for anything outside the 34 passages. Thresholds and suggestions follow the cited guidance for most non-pregnant adults; they are not personalised clinical targets.
- **Small local models** sometimes forget to cite; the assistant then asks once more and otherwise shows the source passages instead, so an uncited answer is never presented as verified.
- **Reminders** are logged, not sent: the spec asks for a "reminder log", so the job records who is missing which readings. Sending them (email, push) would be the next step. The job covers *all* patients, including ones who have never logged a reading.
- **Caching** uses the resolved date in the key, so the default "today" report naturally moves to a new key at midnight.
- The green / amber / red colours (below 70, above 180) and the dashed chart lines are only visual hints, not medical advice.

### What I'd improve with more time

- Store the token in an httpOnly cookie (or add refresh tokens) instead of `localStorage`, and add rate limiting on login.
- Use a migration tool (e.g. node-pg-migrate) instead of one `schema.sql` file.
- Let each user set their own time zone instead of one server-wide setting.
- Share one validation schema (e.g. with zod) between the client and the server.
- Filters on the readings list (by date range or slot) and CSV export for doctors.
- Doctor role: invitations by email (so a patient can invite a doctor who isn't signed up yet), notes from the doctor on a report, and an admin who verifies doctor accounts.
- End-to-end tests with Playwright and a GitHub Actions workflow to run all tests on every push.
- Send the reminders for real (email or push notification) instead of only logging them, with a per-patient reminder time and an opt-out.
- Grow the knowledge base (pregnancy, children, foot care, eye checks…) with a review step by a clinician, and track which questions get "not covered" to decide what to add.
- Real-time alerts to the doctor (WebSocket / push notifications) instead of 30-second polling, plus SMS for urgent alerts.
- Evaluate answer quality automatically: a fixed set of questions with expected sources, run on every change.
- Cache the doctor's patient list too, and add metrics for cache hit rate and job runs.
- Show readings as cards on small screens instead of a table.
