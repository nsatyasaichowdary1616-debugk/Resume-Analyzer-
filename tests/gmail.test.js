import test from "node:test";
import assert from "node:assert/strict";
import { gmailOptions } from "../gmail.js";
import { startGmail } from "../gmail-session.js";
import { deliver } from "../api/feedback.js";
import { setup } from "../records.js";
const env = setup({
  EMAIL_PROVIDER: "gmail",
  EMAIL_MODE: "live",
  GMAIL_USER: "teacher@gmail.com",
  GMAIL_APP_PASSWORD: "abcd efgh ijkl mnop",
});
const input = {
  code: env.REPORT_ACCESS_CODE,
  to: "student@example.org",
  consent: true,
  data: {
    role: "Data Analyst",
    total: 2,
    weak: [],
    missing: ["SQL"],
    issues: [3],
  },
};
test("Gmail uses authenticated TLS and preserves consent and instructor gates", async () => {
  const opts = gmailOptions(env);
  assert.equal(opts.host, "smtp.gmail.com");
  assert.equal(opts.port, 465);
  assert.equal(opts.secure, true);
  assert.equal(opts.tls.rejectUnauthorized, true);
  assert.equal(opts.auth.pass.length, 16);
  assert.throws(() => setup({ ...env, GMAIL_APP_PASSWORD: "bad" }));
  let calls = 0;
  const fake = () => ({
    sendMail: async (m) => {
      calls++;
      assert.equal(m.from, env.GMAIL_USER);
      assert.deepEqual(m.to, [input.to]);
      assert.match(m.text, /SQL/);
      assert.match(m.text, /ATS-style estimate/);
      assert.match(m.text, /Practice exercise/);
      return { accepted: m.to };
    },
    close() {},
  });
  const check = (r, e) =>
    deliver(r, e, undefined, "id", "Practice exercise", fake);
  assert.equal((await check({ ...input, consent: false }, env))[0], 400);
  assert.equal((await check({ ...input, code: "bad" }, env))[0], 403);
  await check(input, { ...env, EMAIL_MODE: "preview" });
  assert.equal(calls, 0);
  assert.equal((await check(input, env))[0], 200);
  assert.equal(calls, 1);
});
test("no credential details in SMTP error output", async () => {
  const [status, msg] = await deliver(input, env, undefined, "", "", () => ({
    sendMail() {
      throw Object.assign(Error("private"), { code: "EAUTH" });
    },
    close() {},
  }));
  assert.equal(status, 502);
  assert.match(msg, /login/);
  assert.doesNotMatch(msg, /private/);
});
test("wizard requires explicit send and receipt confirmation before enabling live mail", async () => {
  for (const [confirm, enable, success, active] of [
    ["no", "", true, false],
    ["yes", "", true, false],
    ["yes", "ENABLE", false, false],
    ["yes", "ENABLE", true, true],
  ]) {
    let sent = 0;
    const answers = [env.GMAIL_USER, env.GMAIL_APP_PASSWORD, confirm, enable];
    const result = await startGmail(
      async (_, secret) => {
        if (answers.length === 3) assert.ok(secret);
        return answers.shift();
      },
      {},
      async (r) => {
        sent++;
        assert.equal(r.to, env.GMAIL_USER);
        return [success ? 200 : 502, "test"];
      },
      () => {},
    );
    assert.equal(sent, confirm === "yes" ? 1 : 0);
    assert.equal(Boolean(result), active);
  }
});
