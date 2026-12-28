import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { randomUUID } from "node:crypto";
import { setup } from "./records.js";
import { deliver } from "./api/feedback.js";
import { gmailAddress, gmailOptions } from "./gmail.js";

export async function startGmail(
  ask,
  env,
  submit = deliver,
  log = console.log,
) {
  const user = (await ask("Personal Gmail address: ")).trim().toLowerCase();
  if (!gmailAddress(user)) throw Error("Use a personal @gmail.com address.");
  const settings = {
    ...env,
    EMAIL_PROVIDER: "gmail",
    EMAIL_MODE: "live",
    GMAIL_USER: user,
    GMAIL_APP_PASSWORD: await ask(
      "Google App Password (hidden, never use your normal password): ",
      true,
    ),
  };
  gmailOptions(settings);
  if (
    (await ask("Send one synthetic test report to your own Gmail? Type yes: "))
      .trim()
      .toLowerCase() !== "yes"
  )
    return;
  const [status, message] = await testGmail(settings, submit);
  log(message);
  if (status !== 200) return;
  if (
    (
      await ask(
        "Check your inbox for Roleproof. If received, type ENABLE to send real student feedback on every authorized Analyze click: ",
      )
    ).trim() !== "ENABLE"
  )
    return;
  return {
    EMAIL_PROVIDER: "gmail",
    EMAIL_MODE: "live",
    GMAIL_USER: user,
    GMAIL_APP_PASSWORD: settings.GMAIL_APP_PASSWORD,
  };
}
export async function wizard() {
  if (!process.stdin.isTTY)
    throw Error("Open Start-Gmail.cmd in an interactive terminal.");
  let muted = false;
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!muted) process.stdout.write(chunk);
      done();
    },
  });
  const ui = createInterface({
    input: process.stdin,
    output,
    terminal: true,
    historySize: 0,
  });
  const ask = async (prompt, secret = false) => {
    if (!secret) return ui.question(prompt);
    process.stdout.write(prompt);
    muted = true;
    try {
      return await ui.question("");
    } finally {
      muted = false;
      process.stdout.write("\n");
    }
  };
  try {
    return await startGmail(ask, process.env);
  } finally {
    ui.close();
  }
}

export async function testGmail(settings, submit = deliver) {
  const user = settings.GMAIL_USER;
  const test = setup(settings);
  return submit(
    {
      to: user,
      code: test.REPORT_ACCESS_CODE,
      consent: true,
      data: {
        role: "Data Analyst",
        total: 4,
        missing: ["SQL"],
        weak: ["Excel"],
        issues: [3],
      },
    },
    test,
    fetch,
    randomUUID(),
  );
}
