import dotenv from "dotenv";
dotenv.config();

export const config = {
  GITHUB_REPO: process.env.GITHUB_REPO,
  GITHUB_TOKEN: process.env.GITHUB_TOKEN,
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  DRY_RUN: /^true$/i.test(process.env.DRY_RUN || "false"),
};

if (!config.GITHUB_REPO) {
  throw new Error("Missing required .env config: GITHUB_REPO");
}
// Allow missing GITHUB_TOKEN or GEMINI_API_KEY for dry-run
if (!config.GITHUB_TOKEN) {
  console.warn(
    "Warning: GITHUB_TOKEN is missing, running in dry-run/mock mode.",
  );
  config.DRY_RUN = true;
}
if (!config.GEMINI_API_KEY) {
  console.warn(
    "Warning: GEMINI_API_KEY is missing, using mock Gemini classification.",
  );
}
