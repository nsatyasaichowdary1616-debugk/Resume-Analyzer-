import { instructor } from "./instructor.js";
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { records, setup } from "./records.js";
import { mkdirSync } from "node:fs";
import { execFile } from "node:child_process";
let session = {};
if (process.argv.includes("--gmail")) {
  const { gmailSession } = await import("./start-gmail.js");
  session = await gmailSession();
  if (!session) process.exit(process.exitCode || 0);
}
const env = setup({ ...process.env, ...session });
const port = Number(env.PORT || 4173);
mkdirSync("private", { recursive: true, mode: 0o700 });
const store = records("private/students.sqlite", env);
const mode = env.EMAIL_MODE === "live" ? "live" : "preview";

const access = instructor(
  process.argv.includes("--open") && !process.env.REPORT_ACCESS_CODE,
);
const types = {
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".html": "text/html",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".pdf": "application/pdf",
};
http
  .createServer(async (req, res) => {
    const path = req.url.split("?")[0];
    const host = req.headers.host;
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    if (!["127.0.0.1:" + port, "localhost:" + port].includes(host))
      return res.writeHead(403).end();
    if (path.startsWith("/api/")) {
      const fail = (status, message) =>
        res
          .writeHead(status, { "Content-Type": "application/json" })
          .end(JSON.stringify({ message }));
      if (
        req.method !== "POST" ||
        req.headers.origin !== "http://" + host ||
        req.headers["content-type"] !== "application/json"
      )
        return fail(403, "Local requests only.");
      try {
        let raw = "";
        req.setEncoding("utf8");
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 12000) return fail(413, "Request too large.");
        }
        const input = JSON.parse(raw);
        if (path === "/api/instructor") {
          const key = access.exchange(input);
          if (!key) return fail(403, "Session unavailable.");
          return res
            .writeHead(200, { "Content-Type": "application/json" })
            .end(JSON.stringify({ key }));
        }
        if (path === "/api/lock") {
          access.lock(input?.session);
          return fail(200, "Locked.");
        }
        if (access.authorized(input?.session))
          input.code = env.REPORT_ACCESS_CODE;
        const [status, message, coaching] = await store.handle(
          path.slice(5),
          input,
        );
        if (path === "/api/export" && status === 200)
          return res
            .writeHead(200, {
              "Content-Type": "text/csv; charset=utf-8",
              "Content-Disposition":
                "attachment; filename=roleproof-students.csv",
            })
            .end(message);
        return res
          .writeHead(status, { "Content-Type": "application/json" })
          .end(JSON.stringify({ message, coaching }));
      } catch {
        return fail(
          500,
          "Could not confirm recording or delivery. Check the export before retrying.",
        );
      }
    }
    try {
      if (!/^\/[\w./-]*$/.test(path) || path.includes("..")) throw Error();
      const file = path === "/" ? "/index.html" : path;
      const content = await readFile("dist" + file);
      res.setHeader(
        "Content-Type",
        types[extname(file)] || "application/octet-stream",
      );
      res.end(
        file === "/index.html"
          ? content
              .toString()
              .replace(
                '<html lang="en">',
                '<html lang="en" data-local="' +
                  mode +
                  '" data-coach="' +
                  (env.GEMINI_ENABLED === "true") +
                  '">',
              )
          : content,
      );
    } catch {
      res.writeHead(404).end();
    }
  })
  .listen(port, "127.0.0.1", () => {
    const url = "http://127.0.0.1:" + port;
    console.log(url, "Email mode", mode);
    if (!process.env.REPORT_ACCESS_CODE && process.stdout.isTTY)
      console.log(
        "Temporary instructor code (keep private)",
        env.REPORT_ACCESS_CODE,
      );
    const launch = access.launch(url);
    if (process.platform !== "win32" && launch !== url)
      console.log("Private one-time launch link", launch);
    if (process.platform === "win32" && process.argv.includes("--open"))
      execFile("explorer.exe", [launch], {
        env: { SystemRoot: process.env.SystemRoot, PATH: process.env.PATH },
      });
  });
