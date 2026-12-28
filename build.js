import { cpSync, mkdirSync } from "node:fs";
mkdirSync("dist/vendor", { recursive: true });
for (const folder of ["web", "samples"])
  cpSync(folder, folder === "web" ? "dist" : "dist/samples", {
    recursive: true,
  });
for (const file of ["pdf.min.mjs", "pdf.worker.min.mjs"])
  cpSync("node_modules/pdfjs-dist/build/" + file, "dist/vendor/" + file);
cpSync(
  "node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
  "dist/vendor/manrope.woff2",
);
for (const [folder, name] of [
  ["pdfjs-dist", "pdfjs"],
  ["@fontsource-variable/manrope", "manrope"],
])
  cpSync(
    "node_modules/" + folder + "/LICENSE",
    "dist/vendor/" + name + "-LICENSE.txt",
  );
cpSync("node_modules/fflate/esm/browser.js", "dist/vendor/fflate.js");
cpSync("node_modules/fflate/LICENSE", "dist/vendor/fflate-LICENSE.txt");
