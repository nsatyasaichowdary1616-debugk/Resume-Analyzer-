// Stable IDs keep older SQLite reports readable. These suggestions do not change the score.
export const tips = {
  summary:
    "Add a short professional summary aligned with the role. Include two relevant skills and one concrete result.",
  skills:
    "Use a Skills heading and list the tools you can demonstrate in plain text.",
  linkedin: "Consider adding an up-to-date LinkedIn profile in the main body.",
  dates: "Use one date style throughout, such as MM/YYYY or Month YYYY.",
  duties:
    "Replace generic duties with an action, your contribution and a verifiable result.",
  repetition:
    "A skill occurs on many lines. Check for repeated keywords and keep distinct examples.",
  layout:
    "Word tables or columns detected. Verify reading order or switch to one column.",
  filename:
    "Use a descriptive filename such as FirstName_LastName_Role_Resume.docx.",
  objective:
    "Replace the objective with a brief summary of what you can deliver.",
};
export function inspect(text, checks, filename = "", layout = false) {
  const flags = [];
  if (/^\s*(?:career )?objective\b/im.test(text)) flags.push("objective");
  else if (
    !/^\s*(?:(?:professional|career|executive) )?(?:summary|profile)\b/im.test(
      text,
    )
  )
    flags.push("summary");
  if (
    !/^\s*(?:(?:core|key|technical|professional|hard) )?(?:skills|competencies|technologies)\b/im.test(
      text,
    )
  )
    flags.push("skills");
  if (!/linkedin\.com\/in\/[^\s]+/i.test(text)) flags.push("linkedin");
  if (
    /\b(?:0?[1-9]|1[0-2])\/\d{4}\b/.test(text) &&
    /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? +\d{4}\b/i.test(
      text,
    )
  )
    flags.push("dates");
  if (
    /\b(?:responsible for|duties included|worked on|tasked with|helped with)\b/i.test(
      text,
    )
  )
    flags.push("duties");
  if (checks.some((c) => c.matches.length >= 6)) flags.push("repetition");
  if (layout) flags.push("layout");
  if (
    /^(?:resume|cv|document|untitled)[\s_()\d-]*\.(docx|pdf)$/i.test(filename)
  )
    flags.push("filename");
  return flags;
}
