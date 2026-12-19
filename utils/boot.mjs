import { mkdir, stat } from "node:fs/promises";

export async function ensureDirectories() {
  for (const d of ["runs", "state", "agents", "utils"]) {
    try {
      await stat(d);
    } catch (e) {
      await mkdir(d, { recursive: true });
    }
  }
}
