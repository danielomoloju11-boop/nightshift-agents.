import { classify } from "../utils/rules.mjs";
import { readProcessed, writeProcessed } from "../utils/processed.mjs";
// Agent 1: Reads GitHub issues & applies labels (bug/feature/question/docs)
import { defineWorkflow, inputStep, toolStep, outputStep, tool, OmegaRuntime, ToolRegistry } from "@future-agi/omega-core";
import { AgentWorkflowRunner } from "@future-agi/omega-core/workflow";
import { FileMemoryStore } from "@future-agi/omega-memory";
import { appendFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { labelIssue, getUnlabeledIssues } from "../utils/github.mjs";

const STATE_DIR = "state";
const RUNS_DIR = "runs";
mkdirSync(STATE_DIR, { recursive: true });
mkdirSync(RUNS_DIR, { recursive: true });

const LOG_FILE = join(RUNS_DIR, `labeler-${new Date().toISOString().slice(0, 10)}.log`);
const STATE_FILE = join(STATE_DIR, "labeler-state.json");

const store = new FileMemoryStore(STATE_FILE);
const CHECKPOINT_TAG = "checkpoint:labeler";

function log(message) {
  const line = `[${new Date().toISOString()}] ${message}\n`;
  appendFileSync(LOG_FILE, line);
  process.stdout.write(line);
}

async function loadState() {
  const records = await store.list("global");
  const record = records
    .filter((r) => r.tags?.includes(CHECKPOINT_TAG))
    .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))[0];
  if (!record) return { lastIssueCheckedAt: null, labeledIssues: [] };
  return JSON.parse(record.content);
}

async function saveState(state) {
  await store.put({
    scope: "global",
    content: JSON.stringify(state),
    tags: [CHECKPOINT_TAG],
    importance: 1,
    kind: "working",
  });
}

const classifyIssue = tool({
  name: "classify_issue",
  description: "Classify a GitHub issue as bug/feature/question/docs",
  inputSchema: { type: "object", properties: { title: { type: "string" }, body: { type: "string" } }, required: ["title"] },
  schema: { type: "object", properties: { title: { type: "string" }, body: { type: "string" } }, required: ["title"], additionalProperties: false },
  execute: async ({ title }) => {
    log(`  classify: "${title}" -> question`);
    return { label: classify(issue.title, issue.body), confidence: 0.9 };
  },
});

const applyLabel = tool({
  name: "apply_label",
  description: "Apply a label to a GitHub issue",
  inputSchema: { type: "object", properties: { number: { type: "number" }, label: { type: "string" } }, required: ["number", "label"] },
  schema: { type: "object", properties: { number: { type: "number" }, label: { type: "string" } }, required: ["number", "label"], additionalProperties: false },
  execute: async ({ number, label }) => {
    log(`  label: issue #${number} as '${label}'`);
    return { number, label, applied: true };
  },
});

const tools = new ToolRegistry();
tools.register(classifyIssue);
tools.register(applyLabel);

const runtime = new OmegaRuntime({ tools });

const workflowDef = defineWorkflow({
  id: "labeler-workflow",
  name: "Issue Labeler",
  steps: [
    inputStep(),
    toolStep("classify", "classify_issue", { arguments: { title: "{{input.title}}" } }),
    toolStep("label", "apply_label", { arguments: { number: "{{input.number}}", label: "{{nodes.classify.content.label}}" } }),
    outputStep("summary", { inputFrom: "nodes.label.content" }),
  ],
});

const runner = new AgentWorkflowRunner({
  runtime,
  onEvent: async (event) => {
    if (event.kind === "workflow.checkpointed") {
      log(`  checkpoint: superstep ${event.superstep}, completed [${event.completedNodeIds.join(", ")}], next [${event.nextNodeIds.join(", ")}]`);
    }
    if (event.kind === "workflow.step.finished") {
      log(`  step finished: ${event.nodeId}`);
    }
  },
});

export async function runLabelerStep() {
  log("=== labeler cycle ===");
  log("heartbeat: labeler alive");

  const state = await loadState();
  state.labeledIssues = readProcessed();
  const issues = await getUnlabeledIssues(state.lastIssueCheckedAt);
  const newIssues = issues.filter((i) => !state.labeledIssues.some((li) => li.number === i.number));

  for (const i of issues) { if (!newIssues.includes(i)) log(`SKIPPED issue #${i.number}`); }
  log(`found ${issues.length} issues, ${newIssues.length} new`);

  for (const issue of newIssues) {
    log(`processing issue #${issue.number}: "${issue.title}"`);
    log(`processing issue #${issue.number}: "${issue.title}"`);
    await runner.run(workflowDef.workflow, {
      input: { title: issue.title, body: issue.body, number: issue.number, created_at: issue.created_at },
    });

    state.lastIssueCheckedAt = issue.created_at;
    const lbl = classify(issue.title, issue.body);
    const ok = await labelIssue(issue.number, lbl, process.env.GITHUB_TOKEN);
    log(`GitHub label ${lbl} on issue #${issue.number}: ${ok ? "ok" : "FAILED"}`);
    state.labeledIssues.push({ number: issue.number, label: lbl });
    await saveState(state);
    writeProcessed(state.labeledIssues);
    log(`issue #${issue.number} labeled and checkpoint saved`);
  }

  log("=== labeler cycle complete ===");
  return state;
}
