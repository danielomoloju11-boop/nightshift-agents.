import fetch from "node-fetch";
import { config } from "./config.mjs";

let mockIssueId = 100;

export async function getUnlabeledIssues(since) {
  if (process.env.DRY_RUN === 'true') {
    // Mock: return several fake issues for mock mode
    return [1,2,3,4,5].map(i => ({
      number: 100 + i,
      title: `Mock Issue #${i}`,
      body: `Body for mock issue #${i}`,
      created_at: new Date(Date.now() - i * 60000).toISOString(),
      labels: [],
    }));
  }
  if (!config.GITHUB_TOKEN || config.DRY_RUN) {
    // Mock: return a fake open issue for dry-run or no-token
    mockIssueId++;
    return [
      {
        number: mockIssueId,
        title: "Mock Issue Title",
        body: "Mock issue body for testing (DRY_RUN or missing token)",
        created_at: new Date().toISOString(),
        labels: [],
      },
    ];
  }
  const url = `https://api.github.com/repos/${config.GITHUB_REPO}/issues?state=open&since=${since}`;
  const resp = await fetch(url, {
    headers: {
      Authorization: `token ${config.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "omega-agent-labeler",
    },
  });
  const issues = await resp.json();
  // Only process actual issues (not PRs), skip those already labeled
  return issues.filter((i) => !i.pull_request && !i.labels.length);
}

export async function labelIssue(number, label, token) {
  if (!token || config.DRY_RUN) {
    // Mock: log action instead of API call
    console.log(`[dry-run] Would label issue #${number} as '${label}'`);
    return true;
  }
  const url = `https://api.github.com/repos/${config.GITHUB_REPO}/issues/${number}/labels`;
  const resp = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `token ${token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "omega-agent-labeler",
    },
    body: JSON.stringify({ labels: [label] }),
  });
  return resp.ok;
}
