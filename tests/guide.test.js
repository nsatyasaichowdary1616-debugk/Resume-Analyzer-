import test from "node:test";
import assert from "node:assert/strict";
import { inspect } from "../web/guide.js";
import { valid } from "../api/feedback.js";
import { report } from "../web/review.js";
test("coaching advice is independent of the score and rejects unknown IDs", () => {
  const guide = inspect(
    "Objective\nResponsible for automation from Jan 2021 to 07/2023",
    [],
    "Resume.docx",
    true,
  );
  assert.deepEqual(guide, [
    "objective",
    "skills",
    "linkedin",
    "dates",
    "duties",
    "layout",
    "filename",
  ]);
  const data = {
    role: "Custom role",
    total: 1,
    missing: [],
    weak: [],
    issues: [],
  };
  assert.equal(report({ ...data, guide }).score, report(data).score);
  assert.match(report({ ...data, guide }).body, /Word tables/);
  assert.ok(valid({ ...data, guide }));
  assert.ok(!valid({ ...data, guide: ["__proto__"] }));
});
test("standard headings and consistent dates pass guide checks", () => {
  assert.deepEqual(
    inspect(
      "Professional Summary\nTechnical Skills: Java\nlinkedin.com/in/test\nJan 2020 to January 2024",
      [],
    ),
    [],
  );
});
