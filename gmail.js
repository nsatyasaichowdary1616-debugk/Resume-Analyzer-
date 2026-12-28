import nodemailer from "nodemailer";
export const gmailAddress = (s) =>
  typeof s === "string" && /^[a-z0-9.]+@gmail\.com$/i.test(s);
export function gmailOptions(env) {
  const user = env.GMAIL_USER;
  const pass = (env.GMAIL_APP_PASSWORD || "").replace(/\s/g, "");
  if (!gmailAddress(user) || !/^[a-zA-Z0-9]{16}$/.test(pass))
    throw Error(
      "Enter a personal Gmail address and the 16-character Google App Password.",
    );
  return {
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    tls: { minVersion: "TLSv1.2", rejectUnauthorized: true },
    auth: { user, pass },
    connectionTimeout: 6000,
    greetingTimeout: 6000,
    socketTimeout: 10000,
    disableFileAccess: true,
    disableUrlAccess: true,
  };
}
export function mailReady(env) {
  if (env.EMAIL_PROVIDER === "gmail") {
    try {
      gmailOptions(env);
      return true;
    } catch {
      return false;
    }
  }
  return (
    (!env.EMAIL_PROVIDER || env.EMAIL_PROVIDER === "resend") &&
    Boolean(env.RESEND_API_KEY && env.REPORT_FROM)
  );
}
export async function sendGmail(
  env,
  message,
  create = nodemailer.createTransport,
) {
  let transport;
  try {
    const options = gmailOptions(env);
    transport = create(options);
    const result = await transport.sendMail({
      from: options.auth.user,
      to: message.to,
      subject: message.subject,
      text: message.text,
    });
    if (result.accepted?.length === 1)
      return [200, "Gmail accepted the report. Inbox delivery is unconfirmed."];
  } catch (e) {
    if (e.code === "EAUTH")
      return [
        502,
        "Gmail rejected the login. Check 2-Step Verification and create a new App Password.",
      ];
    if (e.code === "EENVELOPE")
      return [
        502,
        "Gmail rejected the sender or recipient. Check both addresses.",
      ];
  } finally {
    transport?.close();
  }
  return [
    502,
    "Gmail submission unconfirmed. Check Sent and any bounce notices before retrying.",
  ];
}
