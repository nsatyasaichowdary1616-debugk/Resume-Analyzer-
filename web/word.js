const word = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
export async function readWord(file) {
  if (!file.size || file.size > 5 * 1024 * 1024)
    throw Error("Choose a nonempty DOCX up to 5 MB.");
  const data = await file.arrayBuffer();
  const worker = new Worker(new URL("./word-worker.js", import.meta.url), {
    type: "module",
  });
  let timer;
  try {
    const xml = await new Promise((resolve, reject) => {
      timer = setTimeout(
        () => reject(Error("DOCX timed out. Paste the text instead.")),
        10000,
      );
      worker.onmessage = (e) => resolve(e.data);
      worker.onerror = () => resolve(null);
      worker.postMessage(data, [data]);
    });
    if (!xml || /<!DOCTYPE/i.test(xml))
      throw Error("Use an unlocked DOCX or paste your text.");
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    if (
      doc.querySelector("parsererror") ||
      doc.documentElement.namespaceURI !== word
    )
      throw Error("Unsupported Word format. Paste the resume text.");
    const lines = [];
    for (const p of doc.getElementsByTagNameNS(word, "p")) {
      let line = "";
      for (const node of p.getElementsByTagNameNS(word, "*")) {
        if (
          node.localName === "t" &&
          !node.closest("del") &&
          !node.parentElement.getElementsByTagNameNS(word, "vanish").length
        )
          line += node.textContent;
        if (["br", "tab", "cr"].includes(node.localName)) line += " ";
      }
      lines.push(line.trim());
    }
    const text = lines.join("\n").trim();
    if (text.length < 30 || text.length > 50000)
      throw Error("Use 30 to 50,000 characters of readable body text.");
    const layout =
      doc.getElementsByTagNameNS(word, "tbl").length ||
      Array.from(doc.getElementsByTagNameNS(word, "cols")).some(
        (c) => Number(c.getAttributeNS(word, "num")) > 1,
      );
    return { text, layout: Boolean(layout) };
  } finally {
    clearTimeout(timer);
    worker.terminate();
  }
}
