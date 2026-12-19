import { mkdir, appendFile, readFile, writeFile } from "node:fs/promises";

// State paths
const LABELER_STATE = "./state/labeler.json";
const REPORTER_STATE = "./state/reporter.json";

export async function logAgentStep(agent, payload) {
  await mkdir("runs", { recursive: true });
  const fname = `runs/${agent}-${new Date().toISOString().replace(/[:.]/g, "-")}.log.json`;
  await appendFile(
    fname,
    JSON.stringify({ agent, ts: Date.now(), ...payload }) + "\n",
  );
}

export async function saveLabelerState(state) {
  await writeFile(LABELER_STATE, JSON.stringify(state, null, 2));
}

export async function loadLabelerState() {
  try {
    const buf = await readFile(LABELER_STATE);
    return JSON.parse(buf.toString());
  } catch {
    return { lastIssueCheckedAt: "1970-01-01T00:00:00Z", labeledIssues: [] };
  }
}

export async function saveReporterState(state) {
  await writeFile(REPORTER_STATE, JSON.stringify(state, null, 2));
}

export async function loadReporterState() {
  try {
    const buf = await readFile(REPORTER_STATE);
    return JSON.parse(buf.toString());
  } catch {
    return { lastLabeledNumber: null };
  }
}
