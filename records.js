import { mailReady } from "./gmail.js";
import { coach } from "./coaching.js";
import { DatabaseSync } from "node:sqlite";
import { randomBytes, timingSafeEqual, createHash } from "node:crypto";
import { deliver, valid } from "./api/feedback.js";
import { report } from "./web/review.js";

export function setup(env) {
  const code = env.REPORT_ACCESS_CODE || randomBytes(16).toString("hex");
  if (code.length < 20)
    throw Error(
      "Set REPORT_ACCESS_CODE to at least 20 characters or leave blank for a temporary code.",
    );
  if (env.EMAIL_MODE === "live" && !mailReady(env))
    throw Error(
      "Mail settings incomplete. Run Start-Gmail.cmd for personal Gmail. Set EMAIL_MODE=preview for offline use.",
    );
  return { ...env, REPORT_ACCESS_CODE: code };
}
const hash = (s) => createHash("sha256").update(s).digest();
const cell = (x) =>
  '"' +
  String(x)
    .replace(/^[\s]*[=+@-]/, "'$&")
    .replaceAll('"', '""') +
  '"';
export function records(path, env, send = fetch) {
  const db = new DatabaseSync(path);
  db.exec(
    "CREATE TABLE IF NOT EXISTS checks(id TEXT PRIMARY KEY,checked TEXT,email TEXT,details TEXT,status TEXT)",
  );
  const live = env.EMAIL_MODE === "live";
  return {
    close: () => db.close(),
    async handle(route, input) {
      const authorized =
        typeof input?.code === "string" &&
        timingSafeEqual(hash(env.REPORT_ACCESS_CODE), hash(input.code));
      if (route === "export") {
        if (!authorized) return [403, "Enter the instructor code."];
        const to = String(input.to || "").trim();
        const rows = db
          .prepare(
            "SELECT * FROM checks WHERE ?='' OR email=? COLLATE NOCASE ORDER BY checked DESC",
          )
          .all(to, to);
        if (!rows.length) return [404, "No matching student checks."];
        const table = [
          [
            "UTC",
            "Student email",
            "Role",
            "ATS estimate /100",
            "Matched",
            "Total",
            "Job skills /60",
            "Applied /20",
            "Basics /20",
            "Missing",
            "Weak evidence",
            "Improvements",
            "Email status",
            "Analysis ID",
            "Practice idea",
          ],
        ];
        for (const row of rows) {
          const data = JSON.parse(row.details);
          const { score, parts, fixes } = report(data);
          table.push([
            row.checked,
            row.email,
            data.role,
            score,
            data.total - data.missing.length,
            data.total,
            ...parts.map((p) => p[1]),
            data.missing.join(", "),
            data.weak.join(", "),
            fixes.join(" | "),
            row.status,
            row.id,
            data.coaching || "",
          ]);
        }
        return [
          200,
          "\uFEFF" + table.map((row) => row.map(cell).join(",")).join("\r\n"),
        ];
      }
      if (route !== "check") return [404, "Unknown action."];
      if ((live || env.GEMINI_ENABLED === "true") && !authorized)
        return [
          403,
          "Incorrect instructor code. Check was not recorded or emailed.",
        ];
      const { id, to, data, consent } = input || {};
      if (
        (env.GEMINI_ENABLED === "true" && consent !== true) ||
        typeof id !== "string" ||
        !/^([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/.test(
          id,
        ) ||
        typeof to !== "string" ||
        !valid(data) ||
        ((live || to) &&
          (consent !== true ||
            to.length > 254 ||
            !/^[-\w.+]+@[\w-]+(?:\.[\w-]+)+$/.test(to)))
      )
        return [
          400,
          "Check the email, permission and skill names. Nothing saved or sent.",
        ];
      const { role, total, missing, weak, issues, guide = [] } = data;
      const details = JSON.stringify({
        role,
        total,
        missing,
        weak,
        issues,
        guide,
      });
      const result = db
        .prepare("INSERT OR IGNORE INTO checks VALUES (?,?,?,?,?)")
        .run(
          id,
          new Date().toISOString(),
          to,
          details,
          live ? "Pending / unknown" : "Preview",
        );
      if (!result.changes)
        return [409, "Already recorded. No second message submitted."];
      const coaching = await coach(data, env, send);
      if (coaching)
        db.prepare("UPDATE checks SET details=? WHERE id=?").run(
          JSON.stringify({ ...JSON.parse(details), coaching }),
          id,
        );
      const note =
        env.GEMINI_ENABLED === "true" && !coaching
          ? " · Standard feedback used."
          : "";
      if (!live)
        return [200, "Recorded · Preview only. Nothing sent." + note, coaching];
      const [status, message] = await deliver(
        { to, consent, data, code: input.code },
        env,
        send,
        id,
        coaching,
      );
      db.prepare("UPDATE checks SET status=? WHERE id=?").run(
        status === 200 ? "Accepted" : "Unconfirmed",
        id,
      );
      return [status, "Recorded · " + message + note, coaching];
    },
  };
}
