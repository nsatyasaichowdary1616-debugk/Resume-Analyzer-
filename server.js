import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import handler from "./api/feedback.js";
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
    if (path === "/api/feedback") {
      res.status = (n) => {
        res.statusCode = n;
        return res;
      };
      res.json = (v) => {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(v));
      };
      return handler(req, res);
    }
    try {
      if (!/^\/[\w./-]*$/.test(path) || path.includes("..")) throw Error();
      const file = path === "/" ? "/index.html" : path;
      const content = await readFile("dist" + file);
      res.setHeader(
        "Content-Type",
        types[extname(file)] || "application/octet-stream",
      );
      res.end(content);
    } catch {
      res.writeHead(404).end();
    }
  })
  .listen(4173, "127.0.0.1", () => console.log("http://127.0.0.1:4173"));
