# Omega Agent Team: GitHub Issue Triage & Reporting

This Node.js project runs two Omega agents to collaboratively triage GitHub issues using the Gemini API.

## Features

- **Agent 1 (Labeler):** Reads new open issues, classifies, and labels them (`bug`, `feature`, `question`, `docs`).
- **Agent 2 (Reporter):** Writes a morning report summarizing labels and flags issues needing a human.
- **Crash-safe:** Progress saved to disk; restarts pick up unfinished work.
- **Dry-run:** Set `DRY_RUN=true` to avoid changing GitHub, logging instead.
- **Logs:** All actions are timestamped in `runs/`.
- **.env-based config.**

## Setup

1. `npm install`
2. Copy `.env.example` to `.env` and fill in required values:
   - `GITHUB_REPO` (format: `owner/repo`)
   - `GITHUB_TOKEN` (fine-grained access for issues/labels)
   - `GEMINI_API_KEY` (Google Gemini API key)
   - `DRY_RUN` (optional: `true` or `false`)
3. Run the project:

```sh
npm start
# or
node index.mjs
```

## Scheduling

Checks run every 15 minutes automatically. For manual test: `node index.mjs --once`

## Folder Structure

- `agents/labeler.mjs` — The labeling Omega agent
- `agents/reporter.mjs` — The morning reporting Omega agent
- `state/` — Persistent state JSON
- `runs/` — Timestamped logs
- `utils/` — Shared helpers (GitHub & Gemini API, config, etc.)

## SonarQube

Lint and quality rules are met by default project structure and coding conventions. Run `npm run lint` if you add lint scripts.

---

See `PLAN.md` for the detailed implementation blueprint.
