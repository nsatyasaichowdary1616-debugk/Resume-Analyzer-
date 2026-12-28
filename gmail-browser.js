import http from "node:http";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { testGmail } from "./gmail-session.js";
import { gmailAddress } from "./gmail.js";
export function browserSetup(env, onReady, submit) {
  const token = randomBytes(24).toString("hex");
  const html = readFileSync(
    new URL("./gmail-setup.html", import.meta.url),
    "utf8",
  ).replaceAll("TOKEN", token);
  return new Promise((resolve, reject) => {
    let session,
      origin,
      busy = false;
    const server = http.createServer(async (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("Referrer-Policy", "no-referrer");
      res.setHeader(
        "Content-Security-Policy",
        "default-src 'none'; connect-src 'self'; script-src 'nonce-" +
          token +
          "'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
      );
      const reply = (ok, message) =>
        res
          .writeHead(200, { "Content-Type": "application/json" })
          .end(JSON.stringify({ ok, message }));
      if ("http://" + req.headers.host !== origin)
        return res.writeHead(403).end();
      if (req.method === "GET" && req.url === "/")
        return res
          .writeHead(200, { "Content-Type": "text/html; charset=utf-8" })
          .end(html);
      if (
        req.method !== "POST" ||
        req.headers.origin !== origin ||
        req.headers["x-setup"] !== token ||
        req.headers["content-type"] !== "application/json"
      )
        return res.writeHead(403).end();
      if (busy) return reply(false, "Please wait for the current request.");
      if (req.url === "/enable" && session) {
        busy = true;
        reply(
          true,
          "Student email enabled. Keep the terminal open. Use the new Roleproof tab for instructor access. You can close this setup tab.",
        );
        server.close();
        resolve(session);
        return;
      }
      if (req.url !== "/test") return reply(false, "Send the test first.");
      busy = true;
      session = undefined;
      try {
        let raw = "";
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 1024) return reply(false, "Input too long.");
        }
        const { user, pass } = JSON.parse(raw);
        if (
          !gmailAddress(user) ||
          typeof pass !== "string" ||
          !/^[a-zA-Z0-9]{16}$/.test(pass)
        )
          return reply(
            false,
            "Check your Gmail address and 16-character App Password.",
          );
        const settings = {
          EMAIL_MODE: "live",
          EMAIL_PROVIDER: "gmail",
          GMAIL_USER: user,
          GMAIL_APP_PASSWORD: pass,
        };
        const [status, message] = await testGmail(
          { ...env, ...settings },
          submit,
        );
        if (status === 200) session = settings;
        reply(Boolean(session), message || "Test failed. Check your settings.");
      } catch {
        reply(
          false,
          "Could not complete setup. Check the address, App Password and instructor settings.",
        );
      } finally {
        busy = false;
      }
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      origin = "http://127.0.0.1:" + server.address().port;
      onReady(origin);
    });
  });
}
