import { unzipSync } from "./vendor/fflate.js";
self.onmessage = ({ data }) => {
  try {
    const name = "word/document.xml";
    let count = 0;
    const files = unzipSync(new Uint8Array(data), {
      filter: (entry) => {
        if (entry.name !== name) return false;
        if (++count !== 1 || entry.originalSize > 3000000) throw Error();
        return true;
      },
    });
    if (!files[name]?.length) throw Error();
    postMessage(new TextDecoder("utf-8", { fatal: true }).decode(files[name]));
  } catch {
    postMessage(null);
  }
};
