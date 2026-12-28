import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { coach } from "./coaching.js";
import { deliver } from "./api/feedback.js";
import { setup } from "./records.js";
const ui = createInterface({ input: process.stdin, output: process.stdout });
const data = {
  role: "Data Analyst",
  total: 3,
  missing: ["SQL"],
  weak: ["Excel"],
  issues: [3],
};
const yes = async (prompt) =>
  (await ui.question(prompt)).trim().toLowerCase() === "yes";
try {
  const env = process.env;
  let idea = "";
  if (!env.GEMINI_API_KEY)
    console.log("Gemini skipped. Set GEMINI_API_KEY in .env.");
  else if (
    await yes(
      "Make one Gemini request with synthetic skills? Provider charges may apply. Type yes to test: ",
    )
  ) {
    idea = await coach(data, { ...env, GEMINI_ENABLED: "true" });
    console.log(
      idea ||
        "No valid response. Check model access, key restrictions, quota and connection.",
    );
  }
  if (!env.RESEND_API_KEY || !env.REPORT_FROM)
    console.log("Email skipped. Set RESEND_API_KEY and REPORT_FROM in .env.");
  else {
    const to = (
      await ui.question("Your own test inbox (Enter to skip): ")
    ).trim();
    if (
      to &&
      (await yes(
        "Send one synthetic report to " +
          to +
          " even in preview mode? Type yes to send: ",
      ))
    ) {
      const settings = setup({ ...env, EMAIL_MODE: "live" });
      const [status, message] = await deliver(
        { data, to, code: settings.REPORT_ACCESS_CODE, consent: true },
        settings,
        fetch,
        randomUUID(),
        idea,
      );
      console.log(message);
      if (status === 200)
        console.log(
          "Check your inbox, spam folder and the Resend delivery log.",
        );
    }
  }
} finally {
  ui.close();
}
