import { config } from "./config.mjs";

let mockIssueId = 100;

export async function getUnlabeledIssues() {
  if (process.argv.includes("--mock")) {
    const out = [];
    for (let i = 1; i <= 5; i++) {
      out.push({ number: 100 + i, title: `Mock Issue #${i}`, body: `Body for mock issue #${i}`, created_at: new Date().toISOString(), labels: [] });
    }
    return out;
  }
  const url = `https://api.github.com/repos/${config.GITHUB_REPO}/issues?state=open&per_page=50`;
  const resp = await fetch(url, {
    headers: {
      Authorization: `token ${config.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "omega-agent-labeler",
    },
  });
  const issues = await resp.json();
  if (!Array.isArray(issues)) {
    console.log("GitHub error: " + resp.status + " " + JSON.stringify(issues).slice(0, 150));
    return [];
  }
  return issues.filter((i) => !i.pull_request && !i.labels.length);
}

export async function labelIssue(number, label, token) {
  if (!token || config.DRY_RUN || process.argv.includes("--mock")) {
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
