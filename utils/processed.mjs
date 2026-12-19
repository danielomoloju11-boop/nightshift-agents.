import { readFileSync, writeFileSync, renameSync, mkdirSync } from "node:fs";
const FILE = "state/processed.json";
export function readProcessed() {
  try { return JSON.parse(readFileSync(FILE, "utf8")).issues || []; } catch { return []; }
}
export function writeProcessed(issues) {
  mkdirSync("state", { recursive: true });
  const tmp = FILE + ".tmp";
  writeFileSync(tmp, JSON.stringify({ updated: new Date().toISOString(), issues }, null, 2));
  renameSync(tmp, FILE);
}
