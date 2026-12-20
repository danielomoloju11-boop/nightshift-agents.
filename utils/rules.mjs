export function classify(title = "", body = "") {
  const t = (title + " " + body).toLowerCase();
  if (/(crash|error|bug|broken|fail|exception|nothing|not working|freez|doesn.t work)/.test(t)) return "bug";
  if (/(readme|docs|documentation|typo|guide|tutorial|out of date)/.test(t)) return "docs";
  if (/(add |feature|support for|would be nice|please add|request|enhancement)/.test(t)) return "feature";
  if (/(how do|how to|\?|why |what is|help)/.test(t)) return "question";
  return "question";
}
