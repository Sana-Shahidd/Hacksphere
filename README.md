# Flood Relief Planner

## Run
Python 3.9+, no packages to install. Copy `.env.example` to `.env` and set your model.

    python relief.py pack.txt        # full run
    python relief.py message.txt     # update, same command

Open `out/report.html`. The trace is printed and saved to `out/trace.txt`.

## Web app (React)
The web app runs the same pipeline. The Python API uses only the standard library; the front end needs Node 18+.

Development (two terminals):

    python server.py                 # API on http://localhost:8000
    cd web && npm install && npm run dev   # app on http://localhost:5173

Single server (production): build once, then the API also serves the app.

    cd web && npm run build
    python server.py                 # open http://localhost:8000

The app opens on an animated intro (message swirl → AI core → six checked areas, then an auto-scrolling tour;
**Skip Intro** jumps to the end). **Build your relief plan** opens the dashboard at `#app`: a dark sidebar with
3D tile navigation, and one scrolling page with Overview (checks, key figures, message feed, scroll-driven
"from message to plan" story), Operations (daily plan per area + model trace), Budget (fund pools) and
Decisions (what each message did, and why). The accent colour shifts per section; all motion is disabled
under reduced-motion settings.

In the feed: paste messages, upload a .txt or click **Load demo**, then **Build plan**.

Header tools (dashboard; language and theme also on the intro):
- **EN / اردو / Roman** — the whole interface in English, Urdu (right-to-left, Nastaliq) or Roman Urdu.
  Message text and the planner's rule reasons stay as written.
- **Read aloud** — speaks a short plan summary in the chosen language (browser speech). If the device has no
  Urdu voice it says so and reads the English summary.
- **Download** — print / save as PDF (print layout), the full HTML report, the daily plan as CSV (Excel),
  plan data as JSON, and the model trace.
- **Light / Dark** — remembered per browser; defaults to the system setting.

**Model** (feed card): Gemini, Claude, GPT, Perplexity or Groq. Add each key to `.env` (see `.env.example`).
A provider without a key falls back to Gemini (`GEMINI_API_KEY`), then to the `LLM_*` endpoint; the app and the
trace always say who actually answered and why. Claude uses the official Anthropic SDK (`pip install anthropic`,
loaded only when Claude is picked) with server-side refusal fallbacks enabled; the others use their
OpenAI-compatible endpoints with the standard library.

**Edit a message** (Decisions → Messages → ✎ Edit): change the text and press **Save & re-process**. Only that
message is re-read by the model; every other message keeps its facts, then rules and the plan are recomputed.

**Partners** (fifth section, or the app shortcut `/#partners`): search NGOs, welfare societies and hospitals by
name, city, service or note; filter by type and service, or show only partners that can cover what the current
plan is short of. **Contact** drafts a collaboration request from the plan's own numbers and gaps, in the UI
language, and opens your email, WhatsApp or SMS app with it (nothing is sent until you press send there). Every
request is kept in the outreach log with a status (sent, replied, agreed, declined). The seed list in
`data/partners.json` is fictional demo data; partners you add and the log live in `data/partners.local.json`
(git-ignored), so clearing an operation keeps them.

**Install as an app (PWA):** open the built app (`python server.py`, http://localhost:8000) in Chrome or Edge and
press **Install app** in the header (or the install icon in the address bar). It opens in its own window, has
Planner and Partners shortcuts, and works offline with the last saved plan and partner list (runs and edits need
the server). On a phone, serve it over HTTPS and use "Add to home screen".

**At a glance** charts: camp occupancy against capacity, spending by day stacked by use, and what happened to
each message. Hover for exact values; every chart has a table view.

API: `GET /api/state`, `GET /api/sample`, `POST /api/run {"text", "mode": "auto|new|update"}`, `POST /api/reset`.
A demo pack is in `samples/demo-pack.txt`.

A file with 6 or more messages starts a new operation; a smaller file updates the current one.

## Deploy (free, on Render)
The repository includes a `Dockerfile` (builds the React app, runs `server.py`) and a `render.yaml` blueprint.

1. Sign in at render.com with GitHub, then **New > Blueprint** and pick this repository.
2. When asked, enter `GEMINI_API_KEY` (your key) and `APP_PASSWORD` (any password; the site asks for it).
3. **Deploy**. The site is served at `https://flood-relief-planner.onrender.com` (or the name Render shows).

Free-tier notes: the service sleeps after 15 minutes idle (first visit then takes about a minute), and its disk
is temporary, so plans and partners added online reset when it restarts. Keys stay in Render's settings, never in git.
The same image runs anywhere that takes a Dockerfile (Koyeb, Hugging Face Spaces, Fly.io): set `GEMINI_API_KEY`,
`APP_PASSWORD`, and the port in `PORT`.

## How it works
| File | Job | Model? |
|---|---|---|
| llm.py | One batched call reads messages into typed facts | Yes, the only one |
| rules.py | Authority, conflicts, rejection with the broken rule | No |
| planner.py | Five-day plan and validation | No |
| report.py | Trace and HTML page | No |
| relief.py | `run(text)` pipeline + command line | No |
| server.py | HTTP API for the web app | No |
| web/ | React front end (Vite + TypeScript) | No |

## Decision rules
- Family counts that disagree: the higher one wins (newest per sender).
- Prices: the newest wins.
- Each kind of fact can be changed only by certain senders.
- A proposed action never changes facts; it is checked against weight, road and fund rules.
- Money never crosses fund pools; released instalments are respected.
- When short: medicine run first, then food, then shelter; larger camps first.

## Assumptions and limits
- One medicine run per day visits every camp the powered vehicle can reach.
- Medicine and bedding weight is not stated, so it is not counted. Each is bought once per person or family.
- A vehicle may make several trips a day; at most 4 per camp per day.
- Constraint types with no matching rule are listed as NOT ENFORCED for the coordinator.
