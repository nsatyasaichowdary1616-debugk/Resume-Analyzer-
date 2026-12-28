import test from "node:test";
import assert from "node:assert/strict";
import { roles, detect, sample, analyze } from "../web/engine.js";
import { description, report, assess, hint } from "../web/review.js";
import { deliver } from "../api/feedback.js";
const role = Object.keys(roles)[0];
const data = assess(sample, analyze(sample, roles[role]).checks, role);
const env = {
  EMAIL_MODE: "live",
  REPORT_FROM: "team@example.org",
  REPORT_ACCESS_CODE: "test-only-access-code",
  RESEND_API_KEY: "fake",
};
const input = {
  data,
  to: "student@example.org",
  consent: true,
  code: env.REPORT_ACCESS_CODE,
};
test("job examples round trip", () => {
  for (const [key, list] of Object.entries(roles))
    assert.deepEqual(new Set(detect(description(key))), new Set(list));
});
test("measured scope earns points, missing email loses five", () => {
  assert.deepEqual(data.issues, [0]);
  assert.equal(report(data).score, 75);
  assert.match(report(data).body, /contact email/);
  assert.match(report(data).body, /Monitoring/);
  assert.equal(
    hint("Monitoring", "Built telemetry alerts"),
    "Built telemetry alerts",
  );
});
test("bare mentions earn no applied points", () => {
  const text = "Skills include Python, Python, Python.";
  const d = assess(text, analyze(text, ["Python"]).checks, role);
  assert.equal(report(d).score, 60);
  assert.deepEqual(d.weak, ["Python"]);
});
test("preview, invalid requests and bad credentials never call provider", async () => {
  let calls = 0;
  for (const [request, settings, status] of [
    [input, {}, 200],
    [input, { ...env, REPORT_FROM: "" }, 200],
    [{ ...input, code: "" }, env, 403],
    [{ ...input, to: "a@b.org\r\nBcc:x@y.com" }, env, 400],
    [{ ...input, consent: false }, env, 400],
    [{ ...input, data: { ...data, issues: [9] } }, env, 400],
  ]) {
    assert.equal((await deliver(request, settings, () => calls++))[0], status);
  }
  assert.equal(calls, 0);
});
test("provider receives a templated report and stable retry key", async () => {
  const requests = [];
  const send = async (url, opts) => {
    requests.push(opts);
    return Response.json({ id: "test" });
  };
  for (let i = 0; i < 2; i++)
    assert.equal((await deliver(input, env, send))[0], 200);
  assert.equal(
    requests[0].headers["Idempotency-Key"],
    requests[1].headers["Idempotency-Key"],
  );
  assert.equal(JSON.parse(requests[0].body).text, report(data).body);
  assert.doesNotMatch(requests[0].body, /Mira|invoice|test-only-access-code/);
  assert.equal(
    (
      await deliver(input, env, async () => {
        throw Error();
      })
    )[0],
    502,
  );
});
