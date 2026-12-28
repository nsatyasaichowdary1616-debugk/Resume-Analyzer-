export const roles = {
  "AI Automation Engineer": [
    "Python",
    "REST APIs",
    "SQL",
    "n8n",
    "Webhooks",
    "Docker",
    "LLM integration",
    "Monitoring",
  ],
  "Data Analyst": [
    "SQL",
    "Excel",
    "Power BI",
    "Python",
    "Data cleaning",
    "Statistics",
    "Tableau",
    "DAX",
  ],
  "Generative AI Engineer": [
    "Python",
    "LLM integration",
    "RAG",
    "Vector databases",
    "Evaluation",
    "FastAPI",
    "Docker",
    "Prompt engineering",
  ],
  "Forward Deployed Engineer": [
    "Python",
    "REST APIs",
    "SQL",
    "Docker",
    "Deployment",
    "TypeScript",
    "Customer discovery",
    "Monitoring",
  ],
  "Full Stack Developer": [
    "JavaScript",
    "React",
    "Node.js",
    "REST APIs",
    "SQL",
    "Git",
    "Testing",
    "Docker",
  ],
};
const aliases = {
  "REST APIs": [
    "REST API",
    "RESTful API",
    "RESTful APIs",
    "REST endpoints",
    "RESTful services",
  ],
  Webhooks: ["webhook"],
  "LLM integration": [
    "LLMs",
    "LLM",
    "OpenAI API",
    "Gemini API",
    "Claude API",
    "large language models",
  ],
  "Power BI": ["PowerBI"],
  Monitoring: ["observability", "Grafana", "Prometheus"],
  "Vector databases": [
    "Pinecone",
    "ChromaDB",
    "pgvector",
    "Qdrant",
    "vector database",
  ],
  RAG: ["retrieval augmented generation", "retrieval-augmented generation"],
  "Prompt engineering": ["prompt design"],
  Evaluation: ["evals", "evaluations"],
  "Node.js": ["NodeJS", "Node JS"],
  JavaScript: ["JS"],
  TypeScript: ["TS"],
  React: ["React.js", "ReactJS"],
  Deployment: ["deployed", "deploying"],
  Testing: ["pytest", "unit tests", "Jest"],
  "Data cleaning": ["data cleansing", "cleaned data"],
  Excel: ["MS Excel"],
  AWS: ["Amazon Web Services"],
  GCP: ["Google Cloud"],
  "Machine learning": ["ML"],
  Kubernetes: ["K8s"],
  PostgreSQL: ["Postgres"],
};
const catalog = [
  ...new Set([
    ...Object.values(roles).flat(),
    ...Object.keys(aliases),
    ..."HTML|CSS|C++|C#|Java|Go|Selenium|Azure|Snowflake|Pandas|NumPy|dbt|Airflow|Spark|BigQuery|ETL|Figma|MongoDB|GitHub Actions|Zapier|Power Automate|Django|Flask|LangChain|PyTorch|TensorFlow|SaaS|CI/CD|Redis|Linux|Next.js|Vue|Kafka|Salesforce|Jira|GraphQL|NLP|GitHub|Terraform|Streamlit|MySQL|Tableau|Looker|Google Sheets".split(
      "|",
    ),
  ]),
];
const canonical = new Map(
  catalog.flatMap((k) =>
    [k, ...(aliases[k] || [])].map((x) => [x.toLowerCase(), k]),
  ),
);
export function skills(input) {
  const result = new Map();
  for (const raw of input.split(/[,;\n]/)) {
    const term = raw.trim().replace(/\s+/g, " ");
    if (!term) continue;
    if (term.length > 60 || !/[\p{L}\p{N}]/u.test(term))
      throw Error("Use short skill names, up to 60 characters each.");
    const k = canonical.get(term.toLowerCase()) || term;
    result.set(k.toLowerCase(), k);
  }
  if (!result.size || result.size > 30)
    throw Error("Enter between 1 and 30 skills.");
  return [...result.values()];
}
function pattern(skill) {
  const words = [
    skill,
    ...(Object.hasOwn(aliases, skill) ? aliases[skill] : []),
  ];
  const escaped = words.map((x) =>
    x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replaceAll(" ", "\\s+"),
  );
  return new RegExp(
    "(?<![\\p{L}\\p{N}_])(?:" + escaped.join("|") + ")(?![\\p{L}\\p{N}_])",
    "iu",
  );
}
export function detect(text) {
  return catalog.filter((k) => pattern(k).test(text));
}
export function analyze(text, list) {
  if (text.trim().length < 30 || text.length > 50000)
    throw Error("Use 30 to 50,000 characters of resume text.");
  const lines = text
    .normalize("NFKC")
    .split(/[\n]+|(?<=[.!?])\s+/)
    .map((x) => x.trim())
    .filter(Boolean);
  const checks = list.map((skill) => {
    const re = pattern(skill);
    const matches = lines.filter((line) => re.test(line));
    return { skill, matches };
  });
  const found = checks.filter((x) => x.matches.length).length;
  return { checks, found, percent: Math.round((found * 100) / checks.length) };
}
export const sample = `Mira Rao
Automation developer • Bengaluru
PROJECT EXPERIENCE
Invoice triage
Built a Python service that validates invoices and flags duplicates before approval.
Connected n8n to REST APIs for approval routing across three queues.
Verified signed webhooks and replayed failed runs in a sandbox.
Operations analytics
Used SQL to trace failed payments across 12,000 synthetic records.
Packaged the service with Docker and added unit tests for retry handling.
EDUCATION
B.Tech, Computer Science • 2025`;
