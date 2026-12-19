import { runLabelerStep } from "../agents/labeler.mjs";
import { runReporterStep } from "../agents/reporter.mjs";

const FIFTEEN_MINUTES = 15 * 60 * 1000;

export async function scheduleMainWorkflow() {
  async function runCycle() {
    await runLabelerStep();
    await runReporterStep();
  }
  await runCycle(); // Run once immediately
  setInterval(runCycle, FIFTEEN_MINUTES);
}
