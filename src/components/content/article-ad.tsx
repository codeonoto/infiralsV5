"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import s from "./article-actions.module.css";

declare global {
  interface Window { adsbygoogle?: Record<string, never>[] }
}

export function ArticleAd({ publisherId, slot }: { publisherId: string; slot: string }) {
  const pathname = usePathname();
  const ad = useRef<HTMLModElement>(null);
  const requestedAd = useRef<HTMLModElement | null>(null);
  // ArticleActions also appears in the authenticated Article Room preview.
  const publicArticle = /^\/(news|guides|blog)\/.+/.test(pathname);

  function requestAd() {
    if (!ad.current || requestedAd.current === ad.current || ad.current.hasAttribute("data-adsbygoogle-status")) return;
    requestedAd.current = ad.current;
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); }
    catch { requestedAd.current = null; /* Ad blockers must not break reading. */ }
  }

  useEffect(() => {
    if (publicArticle && window.adsbygoogle) requestAd();
  }, [pathname, publicArticle]);

  if (!publicArticle) return null;
  return <aside className={s.ad} aria-label="Advertisement">
    <span className={s.adLabel}>Advertisement</span>
    <ins key={pathname} ref={ad} className="adsbygoogle" style={{ display: "block" }} data-ad-client={publisherId} data-ad-slot={slot} data-ad-format="auto" data-full-width-responsive="true" />
    <Script id="infirals-adsense" async strategy="afterInteractive" crossOrigin="anonymous" src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisherId}`} onReady={requestAd} />
  </aside>;
}
