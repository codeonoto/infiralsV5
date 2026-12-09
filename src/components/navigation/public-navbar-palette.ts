export function publicNavbarPalette(mode: "light"|"dark", tone: string, homepage = false) {
  if (tone === "xskill") {
    return {
      "--public-bg": "var(--xskill-nav-paper)",
      "--public-ink": "var(--xskill-nav-ink)",
      "--nav-control-bg": "var(--xskill-nav-panel)",
      "--nav-control-fg": "var(--xskill-nav-ink)",
      "--public-button-bg": "var(--xskill-nav-button)",
      "--public-button-ink": "var(--xskill-nav-button-ink)",
    };
  }
  if (tone === "creators") return {"--public-bg":mode === "dark" ? "#182d8c" : "#0038ff","--public-ink":"#ffffff","--nav-control-bg":mode === "dark" ? "#101f68" : "#0027b8","--nav-control-fg":"#ffffff","--public-button-bg":"#fff100","--public-button-ink":"#141414"};
  const dark=mode==="dark"||tone==="dark";
  const layered = mode === "dark" && homepage;
  const background = layered && tone === "dark" ? "#000000" : "#141414";
  return {"--public-bg":dark?background:tone==="white"?"#ffffff":"#e5e5e5","--public-ink":dark?"#f1f0e9":"#171b1e","--nav-control-bg":dark?(layered && tone === "white" ? "#303030" : "#242424"):tone==="white"?"#f3f3f3":"#ffffff","--nav-control-fg":dark?"#f1f0e9":"#171b1e","--public-button-bg":dark?"#fff100":"#171b1e","--public-button-ink":dark?"#141414":"#ffffff"};
}
