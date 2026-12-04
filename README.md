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

In the app: paste messages, upload a .txt or click **Load demo**, then **Build plan**. Tabs show the overview
(figures, checks, warnings, decisions), the daily plan per area, fund balances, every message with the facts
read from it and any rejection, and the full model trace with token counts.

API: `GET /api/state`, `GET /api/sample`, `POST /api/run {"text", "mode": "auto|new|update"}`, `POST /api/reset`.
A demo pack is in `samples/demo-pack.txt`.

A file with 6 or more messages starts a new operation; a smaller file updates the current one.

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
