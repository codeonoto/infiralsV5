"use client";

import { BrandLogo } from "@/components/brand-logo";
import Image from "next/image";
export function AccountArt({ fixedQuote = false }: { fixedQuote?: boolean }) {
  return <aside className="accounts-art" aria-label="Welcome to INFIRALS">
      <div className="accounts-art-copy">
        <div className="accounts-art-brand"><BrandLogo decorative /><span>INFIRALS</span></div>
        {fixedQuote && <div className="accounts-gaming-illustration"><Image src="/assets/accounts/auth-gaming-themed.webp" alt="" width={720} height={540} sizes="(max-width:800px) 1px, 320px" /></div>}
        <div className="accounts-art-content"><span className="accounts-welcome-label">A place for your people</span><p className="accounts-art-title">{fixedQuote ? <>Play. Create.<br />Learn. Together.</> : "Start your journey here."}</p><p className="accounts-art-description">A community for the players, the creators, and the curious.</p></div>
      </div>
  </aside>;
}
