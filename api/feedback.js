import { mailReady, sendGmail } from "../gmail.js";
import { tips } from "../web/guide.js";
import { createHash, timingSafeEqual } from "node:crypto";
import { report } from "../web/review.js";
import { roles } from "../web/engine.js";
export function valid(d) {
  if (
    !d ||
    (d.guide !== undefined &&
      (!Array.isArray(d.guide) ||
        d.guide.length > Object.keys(tips).length ||
        new Set(d.guide).size !== d.guide.length ||
        !d.guide.every(
          (id) => typeof id === "string" && Object.hasOwn(tips, id),
        ))) ||
    ![...Object.keys(roles), "Custom role"].includes(d.role) ||
    !Number.isInteger(d.total) ||
    d.total < 1 ||
    d.total > 30 ||
    ![d.weak, d.missing, d.issues].every(Array.isArray)
  )
    return false;
  const terms = [...d.weak, ...d.missing];
  return (
    terms.length <= d.total &&
    terms.every(
      (t) =>
        typeof t === "string" &&
        /^[\p{L}\p{N} .+#&()_/-]{1,60}$/u.test(t) &&
        !t.includes("://"),
    ) &&
    d.issues.length <= 4 &&
    new Set(d.issues).size === d.issues.length &&
    d.issues.every((i) => Number.isInteger(i) && i >= 0 && i < 4)
  );
}
const digest = (s) => createHash("sha256").update(s).digest();
export async function deliver(
  input,
  env,
  send = fetch,
  checkId = "",
  coaching = "",
  smtpFactory,
) {
  if (
    !input ||
    input.consent !== true ||
    typeof input.to !== "string" ||
    input.to.length > 254 ||
    !/^[\w.+-]+@[\w-]+(?:\.[\w-]+)+$/.test(input.to) ||
    !valid(input.data)
  )
    return [400, "Check the recipient, skill names and consent."];
  if (
    env.EMAIL_MODE !== "live" ||
    !mailReady(env) ||
    !(env.REPORT_ACCESS_CODE?.length >= 20)
  )
    return [200, "Preview only · Email is disabled. Nothing sent."];
  if (
    typeof input.code !== "string" ||
    !timingSafeEqual(digest(input.code), digest(env.REPORT_ACCESS_CODE))
  )
    return [403, "Instructor code required or incorrect. Nothing sent."];
  const { subject, body } = report(input.data);
  const message = {
    from: env.REPORT_FROM,
    to: [input.to],
    subject,
    text: coaching
      ? body.replace(
          "\n\nThis is a keyword",
          () => "\n\n" + coaching + "\n\nThis is a keyword",
        )
      : body,
  };
  if (env.EMAIL_PROVIDER === "gmail")
    return sendGmail(env, message, smtpFactory);
  const payload = JSON.stringify(message);
  try {
    const result = await send("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.RESEND_API_KEY,
        "Content-Type": "application/json",
        "Idempotency-Key": digest(checkId + payload).toString("hex"),
      },
      body: payload,
      signal: AbortSignal.timeout(8000),
    });
    if (result.ok && (await result.json()).id)
      return [200, "Accepted by email provider · Inbox delivery unconfirmed."];
  } catch {}
  return [
    502,
    "Email acceptance unconfirmed. Check the provider before retrying.",
  ];
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (
    req.method !== "POST" ||
    req.headers["content-type"]?.split(";")[0] !== "application/json"
  )
    return res.status(405).json({ message: "Use JSON POST." });
  try {
    let data = req.body;
    if (data === undefined) {
      let raw = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 12000)
          return res.status(413).json({ message: "Report too large." });
      }
      data = JSON.parse(raw);
    }
    if (JSON.stringify(data).length > 12000)
      return res.status(413).json({ message: "Report too large." });
    const [status, message] = await deliver(data, process.env);
    return res.status(status).json({ message });
  } catch {
    return res.status(400).json({ message: "Invalid report." });
  }
}
