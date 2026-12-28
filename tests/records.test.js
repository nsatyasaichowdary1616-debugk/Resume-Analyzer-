import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { records, setup } from "../records.js";
const env = setup({
  EMAIL_MODE: "live",
  RESEND_API_KEY: "fake",
  REPORT_FROM: "test@example.org",
  GEMINI_ENABLED: "true",
  GEMINI_API_KEY: "fake-gemini",
});
const code = env.REPORT_ACCESS_CODE;
const request = () => ({
  id: randomUUID(),
  to: "student@example.org",
  code,
  consent: true,
  data: {
    role: "Custom role",
    total: 2,
    missing: ["Monitoring"],
    weak: [],
    issues: [0],
  },
});
test("each new check emails once, protects CSV and omits personal data from Gemini", async () => {
  const calls = [];
  const store = records(":memory:", env, async (url, options) => {
    calls.push({ url, ...options });
    if (url.includes("googleapis"))
      return Response.json({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    exercise: "Set an alert.",
                    verify: "Simulate a failure.",
                  }),
                },
              ],
            },
          },
        ],
      });
    return Response.json({ id: "demo" });
  });
  const r = request();
  for (const override of [
    { code: "invalid" },
    { to: "bad" },
    { consent: false },
  ])
    assert.ok((await store.handle("check", { ...r, ...override }))[0] >= 400);
  assert.equal(calls.length, 0);
  assert.equal((await store.handle("check", r))[0], 200);
  assert.equal((await store.handle("check", r))[0], 409);
  assert.equal((await store.handle("check", request()))[0], 200);
  assert.equal(calls.length, 4);
  assert.ok(!calls[0].body.includes(r.to));
  assert.match(calls[1].body, /Set an alert/);
  assert.match(calls[1].body, /ATS-style estimate/);
  assert.notEqual(
    calls[1].headers["Idempotency-Key"],
    calls[3].headers["Idempotency-Key"],
  );
  assert.equal((await store.handle("export", {}))[0], 403);
  assert.equal(
    (await store.handle("export", { code, to: "nobody@example.org" }))[0],
    404,
  );
  const csv = (await store.handle("export", { code, to: r.to }))[1];
  assert.equal(csv.split("\r\n").length, 3);
  assert.match(csv, /Accepted/);
  store.close();
});
test("Gemini failure falls back, failed mail remains exportable", async () => {
  const store = records(":memory:", env, async () => {
    throw Error();
  });
  const result = await store.handle("check", request());
  assert.equal(result[0], 502);
  assert.match(result[1], /Standard feedback/);
  assert.match((await store.handle("export", { code }))[1], /Unconfirmed/);
  store.close();
});
test("no external API in preview and formula-safe export", async () => {
  let calls = 0;
  const store = records(
    ":memory:",
    setup({ REPORT_ACCESS_CODE: code }),
    () => calls++,
  );
  const r = request();
  r.data.missing = ["+SQL"];
  await store.handle("check", r);
  assert.equal(calls, 0);
  assert.match((await store.handle("export", { code }))[1], /'\+SQL/);
  store.close();
});
