import { inspect, tips } from "./guide.js";
import { roles } from "./engine.js";
const duties = {
  "AI Automation Engineer":
    "Build invoice workflows that route exceptions to reviewers. Connect business systems, handle retries and track failed runs.",
  "Data Analyst":
    "Clean subscription records and build weekly dashboards. Explain changes in churn and recommend retention experiments.",
  "Generative AI Engineer":
    "Build a document assistant with grounded answers. Test retrieval quality and track latency and cost per answer.",
  "Forward Deployed Engineer":
    "Run workshops with customer teams. Prototype integrations, deploy pilots and troubleshoot incidents alongside users.",
  "Full Stack Developer":
    "Build accessible dashboards and backend services. Own a feature through code review, release and bug fixes.",
};
export function description(role) {
  return duties[role]
    ? duties[role] + "\nSkills: " + roles[role].join(", ")
    : "";
}
const related = {
  Monitoring: /telemetry|observability|alerting|grafana/i,
  Webhooks: /event callbacks?|signed callbacks?/i,
  "LLM integration": /chat completions|language model|generative model/i,
  Docker: /containeriz|containeris|container image/i,
  SQL: /relational queries|postgres|mysql/i,
  RAG: /retriev\w*.{0,40}(context|documents|chunks)/i,
  "Vector databases": /similarity search|pinecone|faiss/i,
  "Data cleaning": /deduplicat|missing values|imputat/i,
  Testing: /pytest|jest|playwright/i,
  "REST APIs": /HTTP endpoints?|JSON endpoints?/i,
};
export function hint(skill, text) {
  if (Object.hasOwn(related, skill))
    return text
      .split(/\n/)
      .find((line) => related[skill].test(line))
      ?.slice(0, 260);
}
const action =
  /\b(achieved|increased|streamlined|cut|launched|grew|built|made|created|developed|designed|implemented|automated|deployed|optimized|analysed|analyzed|connected|verified|used|packaged|managed|led|improved|reduced|maintained|integrated|wrote|tested|delivered|scaled|migrated|trained|evaluated)\b/i;
const basics = [
  [
    /[\w.+-]+@[\w.-]+\.\w{2,}/,
    "Add a professional contact email near your name.",
  ],
  [
    /\b(education|certifications?|qualifications?)\b/i,
    "Use a clear Education or Certifications heading.",
  ],
  [
    /\b(experience|projects?|internships?)\b/i,
    "Group relevant work under Experience or Projects.",
  ],
  [
    /\d\s*(%|ms\b|(?:(?:synthetic|monthly|daily|weekly|active|unique)\s+)?(?:seconds?|hours?|minutes?|users?|records?|requests?|customers?|tasks?|transactions?)\b)/i,
    "Quantify an outcome or scope with a real figure, such as hours saved or records processed.",
  ],
];
export function assess(text, checks, role, filename, layout) {
  const missing = [],
    weak = [];
  for (const { skill, matches } of checks) {
    if (!matches.length) missing.push(skill);
    else if (!matches.some((m) => action.test(m))) weak.push(skill);
  }
  return {
    role,
    total: checks.length,
    missing,
    weak,
    guide: inspect(text, checks, filename, layout),
    issues: basics.flatMap(([pattern], i) => (pattern.test(text) ? [] : [i])),
  };
}
export function report({ role, total, missing, weak, issues, guide = [] }) {
  const found = total - missing.length;
  const parts = [
    ["Job skills", Math.round((60 * found) / total), 60],
    ["Applied skills", Math.round((20 * (found - weak.length)) / total), 20],
    ["Resume basics", 20 - 5 * issues.length, 20],
  ];
  const score = parts.reduce((a, p) => a + p[1], 0);
  const fixes = [
    ...(missing.length
      ? [
          "Missing terms: " +
            missing.join(", ") +
            ". Add only skills you can demonstrate. For a genuine gap, build a small project and document the result.",
        ]
      : []),
    ...(weak.length
      ? [
          "Mentions without a recognized action: " +
            weak.join(", ") +
            ". Describe what you built or changed using each skill.",
        ]
      : []),
    ...issues.map((i) => basics[i][1]),
    ...guide.map((id) => tips[id]),
    "Check each claim against your actual work. Use the pattern “Achieved [outcome], measured by [verified metric], by [action using skill].”",
  ];
  return {
    parts,
    score,
    fixes,
    subject: "Roleproof · " + role + " resume feedback",
    body: [
      "Hello,",
      "",
      "Your resume review for " + role,
      "ATS-style estimate: " + score + "/100",
      found + " of " + total + " skills mentioned",
      ...parts.map(([k, v, m]) => k + ": " + v + "/" + m),
      "",
      "Suggested edits",
      ...fixes.map((x, i) => i + 1 + ". " + x),
      "",
      "This is a keyword and structure estimate. It cannot predict an employer’s screening decision.",
      "Roleproof",
    ].join("\n"),
  };
}
