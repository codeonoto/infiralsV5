// Only geometry is saved: no content or user data. Used solely for full reloads.
export const refreshLayoutBootstrap = `
{
  {
    document.documentElement.dataset.motion = "on";
    const navigation = performance.getEntriesByType("navigation")[0];
    if (navigation?.type === "reload" && !location.pathname.startsWith("/auth/") && location.pathname !== "/account" && !location.pathname.startsWith("/account/")) {
      document.documentElement.dataset.routeRefresh = "true";
      if (location.pathname === "/") document.documentElement.dataset.siteNavigated = "true";
      setTimeout(() => delete document.documentElement.dataset.routeRefresh, 5000);
    }
    try {
      const saved = JSON.parse(sessionStorage.getItem("infirals-refresh-layout") || "null");
      const matrix = value => typeof value === "string" && /^(none|matrix(3d)?\\([0-9., eE+\\-]+\\))$/.test(value);
      if (navigation?.type === "reload" && saved?.path === location.pathname && saved.width === innerWidth && saved.height === innerHeight && Date.now() - saved.time < 60000 && matrix(saved.chapter) && matrix(saved.heroTransform) && [saved.top,saved.left,saved.heroWidth,saved.heroHeight,saved.spacerHeight].every(Number.isFinite)) {
        const style = document.createElement("style");
        style.id = "infirals-refresh-layout";
        const root = "main [data-company-motion]";
        let css = root + " [data-about-chapter]{transform:" + saved.chapter + ";transform-origin:50% 0%}";
        if (saved.pinned) {
          css += root + "::before{content:'';display:block;height:" + saved.spacerHeight + "px}";
          css += root + " > [data-company-hero]{position:fixed;top:" + saved.top + "px;left:" + saved.left + "px;width:" + saved.heroWidth + "px;height:" + saved.heroHeight + "px;margin:0;transform:none}";
        } else {
          css += root + " > [data-company-hero]{transform:" + saved.heroTransform + "}";
        }
        style.textContent = css;
        document.head.appendChild(style);
        setTimeout(() => style.remove(), 5000);
      }
    } catch {}
  }
}`;

export function saveRefreshLayout(root: HTMLElement) {
  const hero = root.querySelector<HTMLElement>("[data-company-hero]");
  const chapter = root.querySelector<HTMLElement>("[data-about-chapter]");
  if (!hero || !chapter) return;
  const rect = hero.getBoundingClientRect();
  try {
    sessionStorage.setItem("infirals-refresh-layout", JSON.stringify({
      path: location.pathname, time: Date.now(), width: innerWidth, height: innerHeight,
      chapter: getComputedStyle(chapter).transform,
      heroTransform: getComputedStyle(hero).transform,
      pinned: getComputedStyle(hero).position === "fixed",
      top: rect.top, left: rect.left, heroWidth: rect.width, heroHeight: rect.height,
      spacerHeight: hero.parentElement?.classList.contains("pin-spacer") ? hero.parentElement.offsetHeight : hero.offsetHeight,
    }));
  } catch {}
}
