let pending: Promise<string> | undefined;

async function fontData(path: string) {
  const response = await fetch(path);
  if (!response.ok) throw new Error("Poster font unavailable");
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Poster font could not be read"));
    reader.readAsDataURL(blob);
  });
}

/** Self-contained fonts also work when production stylesheets are minified. */
export function posterFontCSS() {
  pending ??= Promise.all([
    fontData("/assets/fonts/esports-poster/Anton-Latin.woff2"),
    fontData("/assets/fonts/esports-poster/Inter-Latin.woff2"),
    fontData("/assets/fonts/share/ArchivoNarrow-Regular.ttf"),
  ]).then(([display, ui, body]) =>
    `@font-face{font-family:"Infirals Poster Display";src:url("${display}") format("woff2");font-style:normal;font-weight:400;}` +
    `@font-face{font-family:"Infirals Poster UI";src:url("${ui}") format("woff2");font-style:normal;font-weight:100 900;}` +
    `@font-face{font-family:"Infirals Poster Body";src:url("${body}") format("truetype");font-style:normal;font-weight:400;}`,
  ).catch(error => { pending = undefined; throw error; });
  return pending;
}
