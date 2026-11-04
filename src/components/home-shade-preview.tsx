"use client";



import { useLayoutEffect, useState } from "react";



/** Temporary homepage-only shade picker for owner review. */

export function HomeShadePreview() {

  const [shade, setShade] = useState(23);
  const [active, setActive] = useState(false);

  const [collapsed, setCollapsed] = useState(false);

  const hex = `#${shade.toString(16).padStart(2,"0").repeat(3)}`;

  useLayoutEffect(() => {

    const root = document.documentElement;

    if (!active) return;
    root.dataset.homeShadePreview = "true";

    root.style.setProperty("--home-preview-black", hex);

    return () => { delete root.dataset.homeShadePreview; root.style.removeProperty("--home-preview-black"); };

  }, [hex, active]);

  return <>

    <style>{`

      html[data-home-shade-preview] body,

      html[data-home-shade-preview] .dayos-home,

      html[data-home-shade-preview][data-site-theme=dark] .dayos-home .home-hero,

      html[data-home-shade-preview][data-site-theme=dark] .reference-header.site-header,

      html[data-home-shade-preview][data-site-theme=dark] .header-tone-layer[data-skin],

      html[data-home-shade-preview] .home-white,

      html[data-home-shade-preview] .home-white::before,

      html[data-home-shade-preview] .home-black,

      html[data-home-shade-preview] .home-black::before { background-color:var(--home-preview-black)!important; }

      html[data-home-shade-preview] .header-hero-glass { background:linear-gradient(var(--home-preview-black),transparent)!important; }

      .home-shade-picker { position:fixed; z-index:150; top:50%; left:50%; transform:translate(-50%,-50%); width:min(340px,calc(100vw - 32px)); padding:22px; border:1px solid #687174; border-radius:18px; background:#f4f2eb; color:#171b1e; font:14px/1.5 Arial,Helvetica,sans-serif; box-shadow:0 12px 40px #0005; }

      .home-shade-picker[data-collapsed=true] { top:auto; bottom:20px; transform:translateX(-50%); padding:10px 18px; width:auto; }

      .home-shade-picker header { display:flex; align-items:center; justify-content:space-between; gap:18px; }

      .home-shade-picker button { background:#171b1e; color:#fff; border:0; border-radius:8px; padding:7px 12px; font:inherit; }

      .home-shade-picker label { display:block; margin-top:18px; }

      .home-shade-picker input { display:block; width:100%; margin:18px 0; accent-color:#171b1e; cursor:ew-resize; }

      .home-shade-picker output { display:block; font:600 24px/1.3 monospace; margin-top:10px; }

      .home-shade-picker footer { display:flex; justify-content:space-between; font-size:12px; }

    `}</style>

    <aside className="home-shade-picker" data-collapsed={collapsed} aria-label="Temporary homepage shade preview">

      <header><strong>{collapsed ? (active ? hex : "Current palette") : "Choose the black shade"}</strong><button type="button" onClick={() => setCollapsed(!collapsed)}>{collapsed ? "Adjust" : "Minimize"}</button></header>

      {!collapsed && <><label htmlFor="home-black-shade">Move the slider to compare the background.</label><output htmlFor="home-black-shade">{active ? hex.toUpperCase() : "Current palette"}</output><input id="home-black-shade" type="range" min="0" max="40" value={shade} onChange={event => { setActive(true); setShade(Number(event.target.value)); }}/><button type="button" onClick={() => { setActive(false); setShade(23); }}>Reset to current colours</button><footer><span>Pure black · #000000</span><span>#282828 · Lighter</span></footer></>}

    </aside>

  </>;

}

