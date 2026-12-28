import test from "node:test";
import assert from "node:assert/strict";
import { skills, roles, detect, analyze, sample } from "../web/engine.js";
test("demo score and evidence", () => {
  const r = analyze(sample, roles["AI Automation Engineer"]);
  assert.equal(r.percent, 75);
  assert.deepEqual(
    r.checks.filter((c) => !c.matches.length).map((c) => c.skill),
    ["LLM integration", "Monitoring"],
  );
  assert.match(r.checks[0].matches[0], /Python service/);
});
test("aliases and duplicates count once", () =>
  assert.deepEqual(skills("JS, javascript; SQL\nsql,PowerBI"), [
    "JavaScript",
    "SQL",
    "Power BI",
  ]));
test("word boundaries distinguish related technologies", () => {
  const r = detect("JavaScript, NoSQL and C++ with Kubernetes");
  assert.ok(
    r.includes("C++") &&
      r.includes("JavaScript") &&
      !r.includes("SQL") &&
      !r.includes("Java"),
  );
});
test("arbitrary skill names treated literally", () => {
  assert.equal(analyze(sample, skills("C#, test.*,constructor")).percent, 0);
});
test("invalid inputs fail without a score", () => {
  assert.throws(() => skills("   "));
  assert.throws(() => analyze("too short", ["SQL"]));
  assert.throws(() =>
    skills(Array.from({ length: 31 }, (_, i) => i).join(",")),
  );
});
test("custom role evidence and rounded percentage", () => {
  const r = analyze(
    "Used PowerBI in a sales dashboard. Built an API with FastAPI.",
    skills("Power BI, FastAPI, Docker"),
  );
  assert.equal(r.percent, 67);
  assert.equal(r.checks[1].matches[0], "Built an API with FastAPI.");
});
