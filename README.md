# APEX 40+ | Millisecond Placement Command Center

[![CI](https://github.com/ak-kumawat/planner/actions/workflows/ci.yml/badge.svg)](https://github.com/ak-kumawat/planner/actions/workflows/ci.yml)
![Node.js 24+](https://img.shields.io/badge/Node.js-24%2B-339933?logo=node.js&logoColor=white)
![Zero Dependencies](https://img.shields.io/badge/dependencies-0-blue)
![License: MIT](https://img.shields.io/badge/License-MIT-emerald)

A zero-dependency **Node.js 24 + SQLite / Turso** placement preparation operating system and millisecond study tracker designed for **40+ LPA** Software & AI Engineering targets.

Works **100% offline on your laptop** (using Node's built-in `node:sqlite`) or **$0/month in the cloud** on **Vercel Free + Turso Free** with zero credit card required.

---

## Key Features

- **60fps Millisecond Target Countdown**: Live countdown down to milliseconds toward your target placement date (defaults to `2027-07-01`, customizable in Settings) with progress bar & pace metrics.
- **Personal Study Stopwatch (`+` / `-` / `Edit Watch`)**: Start/pause yourself, add or subtract quick intervals (`-30m` to `+1h`), enter custom `HH:MM:SS` adjustments, or overwrite exact elapsed time — persisted seamlessly across reloads and synced in real time to your heatmap.
- **Forward `Today -> Target` Study Hours Heatmap**: Visualizes daily study intensity from today forward to your target deadline with live hover readouts and streak calculation.
- **5 Standard Preparation Sheets (`56` Modules / `224` Tickable Topics)**:
  1. **DSA (Striver A2Z & SDE Sheet Standard) + CS Core**
  2. **Basic ML & Classical Foundations**
  3. **Good ML, Deep Learning & MLOps**
  4. **GenAI, LLMs & Agentic Systems**
  5. **WebD & Full-Stack AI Engineering**
- **AI Plan Studio**: Generates structured daily or weekly execution schedules — works offline out-of-the-box with the built-in heuristic engine, or connects optionally to **Gemini** / **OpenAI-compatible** APIs.
- **40+ LPA Portfolio Projects & Readiness Score**: Track milestone checklists, architecture notes, repo/demo links, and JSON backup exports.
- **Private Workspace Lock (Optional)**: Set `ACCESS_PASSCODE` to protect public cloud URLs behind an `HttpOnly` HMAC-SHA256 session cookie.

---

## Quick Start (Zero `npm install` Needed)

**Requirement:** [Node.js 24+](https://nodejs.org/) (no external npm packages are required).

### 1. Copy & Run Locally

```bash
git clone https://github.com/ak-kumawat/planner.git
cd planner
npm run open
```

- **Windows:** Double-click `start.bat` (or run `npm run open`).
- **macOS / Linux:** Run `./start.sh` (or `npm run open`).

Open `http://localhost:4040`, go to **Target & AI Setup**, set your own name, target LPA, and deadline date, and start tracking! Local study data is automatically stored in `data/apex40.db` (ignored by Git).

### 2. Optional `.env` Setup

Copy `.env.example` to `.env` if you want custom ports, passcode protection, AI keys, or a remote Turso database locally:

```bash
cp .env.example .env
```

`server/index.js` automatically loads `.env` using Node 24's built-in `process.loadEnvFile()`.

---

## Deploy Your Own Cloud Instance ($0 Free, No Credit Card)

Because free serverless hosts wipe ephemeral container filesystems, cloud hosting pairs **Vercel Free** (static CDN + Node 24 serverless API) with **Turso Free** (persistent SQLite over HTTP).

### Step 1: Create a Free Turso SQLite Database
1. Sign in at [turso.tech](https://turso.tech) with GitHub (Starter plan is free, no credit card needed).
2. Create a database (e.g., `apex40`) in your nearest region (such as `aws-ap-south-1`).
3. Copy your credentials:
   - `TURSO_DATABASE_URL` (`libsql://...turso.io`)
   - **Create Token** -> `TURSO_AUTH_TOKEN`

### Step 2: Deploy to Vercel Free
1. Fork or clone this repository to your own GitHub account.
2. Open [vercel.com](https://vercel.com) -> **Add New -> Project** -> import your repository.
3. Keep **Framework Preset** as **Other** ([vercel.json](vercel.json) automatically serves `public/` and routes `/api/*` through `api/index.js`).
4. Add **Environment Variables**:
   - `TURSO_DATABASE_URL` = your Turso database URL
   - `TURSO_AUTH_TOKEN` = your Turso read/write token
   - `ACCESS_PASSCODE` = your private password for locking the app
   - Optional: `GEMINI_API_KEY` or `OPENAI_API_KEY`
5. Click **Deploy**. On first visit, `/api/health` will show `"dbMode": "turso"` and all schema tables + 56 modules will auto-initialize in Turso.

### Alternative Deployment Options
- **Render Free ([render.yaml](render.yaml)):** Connect via **New -> Blueprint** on [render.com](https://render.com) with `plan: free` and the Turso env vars above.
- **Docker ([Dockerfile](Dockerfile)) / VPS:**
  ```bash
  docker build -t apex40-planner .
  docker run -d -p 4040:4040 -v apex40_data:/data -e ACCESS_PASSCODE="your-passcode" apex40-planner
  ```

---

## Project Architecture

```text
planner/
├── api/
│   └── index.js                # Vercel Node 24 serverless entrypoint (/api/*)
├── public/
│   ├── index.html              # SPA shell & boot loader
│   ├── styles.css              # Responsive dark UI theme
│   └── js/
│       ├── api.js              # Fetch client, formatters & safe markdown renderer
│       ├── app.js              # State store, modals, auth lock & event routing
│       ├── chrono.js           # 60fps countdown, stopwatch adjust/set-exact engine
│       ├── heatmap.js          # Forward Today -> Target heatmap cell generator
│       ├── icons.js            # Zero-dependency inline Lucide-style SVG icons
│       └── views/              # Modular views (dashboard, curriculum, planner, projects, analytics, settings)
├── server/
│   ├── aiPlanner.js            # Smart local planner + optional Gemini/OpenAI integration
│   ├── apiHandler.js           # Shared HTTP/serverless REST router
│   ├── auth.js                 # Timing-safe passcode verification & HMAC session cookies
│   ├── db.js                   # Async schema, migrations, seeding & analytics computation
│   ├── index.js                # Local/Docker HTTP server + static asset server + .env loader
│   ├── seedData.js             # Default settings, 5 tracks, 56 modules (224 topics), starter projects
│   └── sqliteClient.js         # Unified adapter: local node:sqlite vs Turso /v2/pipeline HTTP
├── tests/
│   └── verify.mjs              # Node built-in test runner suite (local SQLite, auth, stopwatch, Turso mock)
├── .github/workflows/ci.yml    # GitHub Actions CI on Node 24
├── Dockerfile                  # Production Node 24 Alpine container
├── render.yaml                 # Render free-tier Blueprint config
├── vercel.json                 # Vercel static CDN + API rewrite config
└── .env.example                # Documented environment variable template
```

---

## Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `4040` | HTTP server port for local / container mode |
| `HOST` | No | `127.0.0.1` (`0.0.0.0` in prod) | Network bind address |
| `DATA_DIR` | No | `./data` | Directory for local `apex40.db` SQLite file |
| `TURSO_DATABASE_URL` | Cloud only | — | Turso `libsql://` or `https://` endpoint (enables cloud HTTP mode) |
| `TURSO_AUTH_TOKEN` | Cloud only | — | Turso bearer token |
| `ACCESS_PASSCODE` | Recommended | — | Enables private login screen + signed `HttpOnly` cookie |
| `GEMINI_API_KEY` | No | — | Optional fallback Gemini API key (can also be set in UI Settings) |
| `OPENAI_API_KEY` | No | — | Optional OpenAI-compatible API key (can also be set in UI Settings) |

---

## API Overview

- `GET /api/health` — Public health check (`{ ok, dbMode, serverNowMs }`)
- `GET /api/auth/status`, `POST /api/auth/login`, `POST /api/auth/logout` — Passcode session management
- `GET /api/state`, `GET /api/export` — Full workspace telemetry snapshot & downloadable JSON backup
- `PATCH /api/settings` — Update candidate name, LPA target, countdown target, study quota, or AI provider
- `GET /api/timer`, `PUT /api/timer` — Sync/edit stopwatch state (`isRunning`, `accumulatedMs`, `startedEpochMs`, `notes`)
- `POST /api/sessions`, `DELETE /api/sessions/:id` — Commit or remove study sessions
- `POST /api/modules`, `PATCH /api/modules/:id`, `DELETE /api/modules/:id` — Curriculum modules & topic checklist ticks
- `POST /api/tasks`, `POST /api/tasks/batch`, `PATCH /api/tasks/:id`, `DELETE /api/tasks/:id` — Daily action queue
- `POST /api/projects`, `PATCH /api/projects/:id` — Portfolio project milestones & notes
- `POST /api/ai/plan` — Generate & save daily/weekly placement plans

---

## Verification & Tests

Run syntax checks and the automated integration test suite (no external test runner needed):

```bash
npm run lint
npm test
```

Tests verify static module delivery, 56-module / 224-topic seeding, stopwatch live heatmap sync, add/subtract/exact-set stopwatch adjustments, passcode authentication, forward `Today -> Target` heatmap generation, and Vercel + Turso `/v2/pipeline` HTTP persistence.

---

## License

Released under the [MIT License](LICENSE). Anyone is free to copy, fork, customize, and deploy this project.
