// Agent 2: Summarizes recently labeled issues & needs-human issues
import { defineWorkflow, inputStep, toolStep, outputStep, tool, OmegaRuntime, ToolRegistry } from "@future-agi/omega-core";
import { AgentWorkflowRunner } from "@future-agi/omega-core/workflow";
import { FileMemoryStore } from "@future-agi/omega-memory";
import { appendFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const STATE_DIR = "state";
const RUNS_DIR = "runs";
mkdirSync(STATE_DIR, { recursive: true });
mkdirSync(RUNS_DIR, { recursive: true });

const LOG_FILE = join(RUNS_DIR, `reporter-${new Date().toISOString().slice(0, 10)}.log`);
const REPORTER_STATE_FILE = join(STATE_DIR, "reporter-state.json");
const LABELER_STATE_FILE = join(STATE_DIR, "labeler-state.json");

const reporterStore = new FileMemoryStore(REPORTER_STATE_FILE);
const labelerStore = new FileMemoryStore(LABELER_STATE_FILE);
const CHECKPOINT_TAG = "checkpoint:reporter";

function log(message) {
  const line = `[${new Date().toISOString()}] ${message}\n`;
  appendFileSync(LOG_FILE, line);
  process.stdout.write(line);
}

async function loadReporterState() {
  const records = await reporterStore.list("global");
  const record = records
    .filter((r) => r.tags?.includes(CHECKPOINT_TAG))
    .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))[0];
  if (!record) return { lastLabeledNumber: null };
  return JSON.parse(record.content);
}

async function saveReporterState(state) {
  await reporterStore.put({
    scope: "global",
    content: JSON.stringify(state),
    tags: [CHECKPOINT_TAG],
    importance: 1,
    kind: "working",
  });
}

async function loadLabelerState() {
  const records = await labelerStore.list("global");
  const record = records
    .filter((r) => r.tags?.includes("checkpoint:labeler"))
    .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))[0];
  if (!record) return { lastIssueCheckedAt: null, labeledIssues: [] };
  return JSON.parse(record.content);
}

const summarizeIssues = tool({
  name: "summarize_issues",
  description: "Summarize labeled issues into a report",
  inputSchema: { type: "object", properties: { count: { type: "number" }, labeled: { type: "array" } }, required: ["count", "labeled"] },
  schema: { type: "object", properties: { count: { type: "number" }, labeled: { type: "array" } }, required: ["count", "labeled"], additionalProperties: false },
  execute: async ({ count, labeled }) => {
    log(`  summarize: ${count} new labeled issues`);
    return { count, labeled, generatedAt: new Date().toISOString() };
  },
});

const tools = new ToolRegistry();
tools.register(summarizeIssues);

const runtime = new OmegaRuntime({ tools });

const workflowDef = defineWorkflow({
  id: "reporter-workflow",
  name: "Issue Reporter",
  steps: [
    inputStep(),
    toolStep("summarize", "summarize_issues", { arguments: { count: "{{input.count}}", labeled: "{{input.labeled}}" } }),
    outputStep("report", { inputFrom: "nodes.summarize.content" }),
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

export async function runReporterStep() {
  log("=== reporter cycle ===");
  log("heartbeat: reporter alive");

  const labelerState = await loadLabelerState();
  const reporterState = await loadReporterState();

  const newLabels = labelerState.labeledIssues.filter(
    (issue) => !reporterState.lastLabeledNumber || issue.number > reporterState.lastLabeledNumber
  );

  log(`found ${newLabels.length} new labeled issues since last report`);

  if (newLabels.length > 0) {
    const result = await runner.run(workflowDef.workflow, {
      input: { count: newLabels.length, labeled: newLabels },
    });

    reporterState.lastLabeledNumber = newLabels[newLabels.length - 1].number;
    await saveReporterState(reporterState);
    log(`report generated for ${newLabels.length} issues, checkpoint saved`);
  } else {
    log("no new labeled issues to report");
  }

  log("=== reporter cycle complete ===");
  return { count: newLabels.length, labeled: newLabels };
}
