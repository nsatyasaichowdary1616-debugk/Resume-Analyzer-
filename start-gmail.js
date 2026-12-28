import { execFile } from "node:child_process";
import { browserSetup } from "./gmail-browser.js";
export async function gmailSession() {
  console.log(
    "Keep this window open. Enter the Google App Password only in the local browser form.",
  );
  return browserSetup(process.env, (url) => {
    console.log("Open Gmail setup at", url);
    if (process.platform === "win32") execFile("explorer.exe", [url], () => {});
  });
}
