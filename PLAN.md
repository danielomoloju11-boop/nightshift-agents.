# Omega Agent Team for GitHub Issue Triage: Plan

## Goal

Set up a Node.js Omega agent project for automated GitHub issue triage on a single repo, using the Gemini API.

## Agents Overview

- **Agent 1 (Labeler)**: Reads new open issues, classifies them, adds one of: `bug`, `feature`, `question`, `docs` (via API unless dry-run).
- **Agent 2 (Reporter)**: Summarizes issues labeled in the last window; notes those needing human attention; writes a daily (morning) report.

## Key Requirements

- Repository set via `.env`.
- Both agents use Gemini API (key from `.env`).
- Check every 15 minutes (cron or node-schedule).
- Dry-run mode: logs actions but does not update GitHub.
- Progress and state persisted on disk: restart picks up where left off.
- Timestamped JSON log for each step, under `runs/`.
- SonarQube checks pass.
- Files: `README.md`, `.env.example`, agent code, logging & state modules.

## Implementation Plan

1. **Environment & Setup**
   - Create `README.md` and `.env.example` templates.
   - `runs/` folder for logs; `state/` for persistence.
2. **Config Loader**
   - Read config from `.env` (repo, Gemini key, dry-run, etc).
3. **Agent 1: Issue Labeler**
   - Fetch new open issues from GitHub (since last checkpoint).
   - Use Gemini model to classify each issue (prompt for one label).
   - Apply label via GitHub API unless dry-run.
   - Record state so repeated issues aren’t processed.
4. **Agent 2: Morning Reporter**
   - Summarize labeled issues from Agent 1.
   - List issues needing manual/human intervention.
   - Write markdown or plaintext report for that day; log all actions.
5. **Gemini Integration**
   - Use Omega SDK's Gemini support, loading API key from `.env`.
6. **Scheduling**
   - Schedule core workflow every 15 minutes (node-cron, or pure JS via setInterval with drift correction).
7. **Dry-run Mode**
   - Prevent API-altering calls to GitHub: only log actions.
8. **Persistence/Crash Safety**
   - Agents write progress to disk (JSON in `state/`).
   - Runner restores last progress on start.
   - Robust to process crash or interrupt.
9. **Logging**
   - Each agent, every step: append timestamped log to `runs/`.
10. **SonarQube**
    - Write code and configuration to pass linting and maintainability checks.

## File Layout

- `index.js|mjs` — Entrypoint & scheduler
- `agents/labeler.js|mjs` — Agent 1 implementation
- `agents/reporter.js|mjs` — Agent 2 implementation
- `state/` — Persistent state (checkpoints, progress)
- `runs/` — Step logs
- `config.js|mjs` — Loads/validates config
- `utils/github.js|mjs` — GitHub API helpers
- `utils/gemini.js|mjs` — Gemini/LLM helpers
- `logging.js|mjs` — General logging utility
- `README.md` — Setup & usage
- `.env.example` — Example environment file
