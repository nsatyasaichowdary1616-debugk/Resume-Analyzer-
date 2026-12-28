export async function readPdf(file) {
  if (
    !file.name.toLowerCase().endsWith(".pdf") ||
    (file.type && file.type !== "application/pdf")
  )
    throw Error("Choose a PDF, DOCX or paste your resume text.");
  if (!file.size || file.size > 5 * 1024 * 1024)
    throw Error("Choose a nonempty PDF up to 5 MB.");
  const data = new Uint8Array(await file.arrayBuffer());
  if (String.fromCharCode(...data.slice(0, 5)) !== "%PDF-")
    throw Error("File contents do not match a PDF.");
  const lib = await import("./vendor/pdf.min.mjs");
  lib.GlobalWorkerOptions.workerSrc = new URL(
    "./vendor/pdf.worker.min.mjs",
    import.meta.url,
  ).href;
  const task = lib.getDocument({
    data,
    stopAtErrors: true,
    useSystemFonts: true,
  });
  let timer;
  async function extract() {
    const doc = await task.promise;
    if (doc.numPages > 8) throw Error("Use a PDF of up to 8 pages.");
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      pages.push(
        content.items
          .map((x) => (x.str || "") + (x.hasEOL ? "\n" : " "))
          .join(""),
      );
    }
    const text = pages.join("\n").trim();
    if (text.length < 30)
      throw Error(
        "Too little readable text. Use a text-based PDF or paste your resume.",
      );
    if (text.length > 50000)
      throw Error("PDF exceeds 50,000 characters. Paste a shorter extract.");
    return text;
  }
  try {
    return await Promise.race([
      extract(),
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(Error("Reading timed out. Paste the text instead.")),
          15000,
        );
      }),
    ]);
  } catch (e) {
    if (e.name === "PasswordException")
      throw Error("Unlock this PDF before importing it.");
    if (e.name === "Error") throw e;
    throw Error("Could not read the PDF. Try another file or paste the text.");
  } finally {
    clearTimeout(timer);
    task.destroy().catch(() => {});
  }
}
