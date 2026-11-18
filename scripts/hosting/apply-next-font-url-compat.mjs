// Check the upstream Webpack fix before building a release.
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export function verifyFontCompatibility() {
  const require = createRequire(import.meta.url);
  const { findFontFilesInCss } = require("next/dist/compiled/@next/font/dist/google/find-font-files-in-css.js");
  const urls = ["https://fonts.gstatic.com/l/font?kit=abc", "https://fonts.gstatic.com/a.otf?version=1"];
  const css = urls.map(url => `@font-face {
    src: url(${url}) format('truetype');
  }`).join("\n");
  const files = findFontFilesInCss(css, []);
  if (files[0]?.ext !== "ttf" || files[1]?.ext !== "otf") {
    throw new Error("NEXT_FONT_URL_SUPPORT_MISSING");
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  verifyFontCompatibility();
  console.log("Next Webpack font URL compatibility verified");
}
