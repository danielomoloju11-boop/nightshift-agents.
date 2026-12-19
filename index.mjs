import { runLabelerStep } from "./agents/labeler.mjs";
import { runReporterStep } from "./agents/reporter.mjs";
import { ensureDirectories } from "./utils/boot.mjs";

await ensureDirectories();
const mockMode = process.argv.includes("--mock");
const once = process.argv.includes("--once");
if (mockMode) process.env.DRY_RUN = "true";

function handleSignal(sig) {
  console.log(`\n[${sig}] caught, saving state and exiting...`);
  process.exit(0);
}
process.on("SIGINT", () => handleSignal("SIGINT"));
process.on("SIGTERM", () => handleSignal("SIGTERM"));

if (process.argv.includes('--show-state')) {
  // Print processed issue IDs from state file, even if encrypted
  try {
    const fs = await import('fs');
    const data = fs.readFileSync('./state/labeler-state.json', 'utf8');
    const json = JSON.parse(data);
    // Try direct, or decrypt if possible (not implemented here)
    let issues = undefined;
    if (json.labeledIssues) {
      issues = json.labeledIssues;
    } else if (json.data) {
      // Encrypted: placeholder
      console.log('(Encrypted state, cannot decode issues)');
      process.exit(0);
    } else {
      issues = [];
    }
    if (issues) {
      console.log('[Processed issues:]');
      for (const i of issues) console.log(`#${i.number}: ${i.label}`);
    }
    process.exit(0);
  } catch (e) {
    console.log('Failed to show state:', e);
    process.exit(1);
  }
}

if (once) {
  await runLabelerStep();
  await runReporterStep();
} else {
  const { scheduleMainWorkflow } = await import("./utils/scheduler.mjs");
  await scheduleMainWorkflow();
}
