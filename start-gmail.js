import { wizard } from "./gmail-session.js";
console.log(
  "Use 2-Step Verification and create an App Password at https://myaccount.google.com/apppasswords",
);
console.log(
  "Close any previous Roleproof server first. Your password is used for this session only.",
);
export async function gmailSession() {
  try {
    const gmail = await wizard();
    if (gmail) {
      return gmail;
    } else console.log("Live student mail was not enabled.");
  } catch (e) {
    console.error(
      e.message?.startsWith("Enter a personal") ||
        e.message?.startsWith("Use a personal")
        ? e.message
        : "Setup stopped. Check Node 24, your instructor code and the extracted package.",
    );
    process.exitCode = 1;
  }
}
