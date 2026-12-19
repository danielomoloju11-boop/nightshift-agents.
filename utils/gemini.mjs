// Gemini (LLM) prompt helper using Omega SDK (Gemini live model or mock fallback)
import { config } from "./config.mjs";
const ISSUE_LABELS = ["bug", "feature", "question", "docs"];

export async function classifyIssue(issue, geminiApiKey) {
  try {
    if (!geminiApiKey || config.DRY_RUN) {
      // In dry-run or missing key mode, return fixed label (simulate classification)
      return "question";
    }
    // Use Omega SDK 'runAgent' with a structure prompt and Gemini model
    const { runAgent } = await import("@future-agi/omega-sdk");
    const prompt = {
      system:
        "You are a GitHub issues triage assistant. Given the title and description, classify the issue as exactly one of: bug, feature, question, docs. Respond ONLY with the label.",
      user: `Title: ${issue.title}\nBody: ${issue.body}`,
    };
    const output = await runAgent({
      id: "github-issue-labeler",
      instructions: "Label GitHub issues as bug, feature, question, or docs.",
      model: "google/gemini-3.5-flash",
      apiKey: geminiApiKey,
      turns: [[prompt]],
    });
    let label = (output.choices?.[0]?.message?.content || "question")
      .trim()
      .toLowerCase();
    // If not matched, fallback to question
    if (!ISSUE_LABELS.includes(label)) label = "question";
    return label;
  } catch (e) {
    // On error, fallback for safety
    return "question";
  }
}
