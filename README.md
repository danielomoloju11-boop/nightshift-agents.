# Night Shift

Night Shift runs two autonomous agents for GitHub issue triage and morning reporting.

## Agents

- **Labeler:** Classifies open GitHub issues as `bug`, `feature`, `question`, or `docs` using keyword rules and applies the label. *(Limitation: Issue labels are derived primarily from keyword rules, and the AI model is used only as a fallback.)*
- **Reporter:** Writes a morning report summarizing labeled issues.

## Setup & Running

1. Copy `.env.example` to `.env` and fill in the required values.
2. Run `node index.mjs`.

### Execution Flags
- `--once`: Runs a single triage pass and exits.
- `--mock`: Runs with mock data for testing without live API calls.

## Crash-Safe Resume

- State is saved to `state/processed.json` after each issue is processed.
- If killed, a resumed run skips finished issues and logs `SKIPPED`.
- `run-forever.sh` automatically restarts the agents if they crash.

## Proof

- **Unattended Run:** Ran from 08:25 to 14:45 UTC on 2026-12-20 with logs saved in `runs/`.
- **Quality Gate:** The SonarQube quality gate passes on `main`.

## AI tools used
- Tirion (Sonar): built the project and rewrote this README.
- GitHub Copilot (GPT-4.1) and free OpenRouter and Google models: used as Tirion's model providers, through their APIs.
- Claude (Anthropic): used as a guide on a phone-only setup, and for several manual code patches (resume state, label rules, label API call).
- At runtime the agents label issues with keyword rules and call no AI model.
