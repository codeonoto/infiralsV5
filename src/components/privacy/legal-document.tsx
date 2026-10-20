import Link from "next/link";
import type { LegalDocument as Document } from "@/content/legal";
import { CookieSettingsButton } from "./browser-preferences";

export function LegalDocument({ document, cookieSettings = false }: { document: Document; cookieSettings?: boolean }) {
  return <main id="main" className="privacy-page" data-nav-tone="white"><article className="privacy-page-inner">
    <h1>{document.title}</h1><p>Updated <time dateTime="2026-10-18">18 October 2026</time></p>
    {document.introduction.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
    <nav className="legal-contents" aria-label="On this page"><h2>On this page</h2><ol>{document.sections.map(section => <li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>)}</ol></nav>
    {document.sections.map((section,index) => <section className="legal-section" id={section.id} key={section.id}>
      <h2>{index+1}. {section.title}</h2>
      {section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
      {section.bullets && <ul>{section.bullets.map(bullet => <li key={bullet}>{bullet}</li>)}</ul>}
      {section.links && <ul className="legal-related-links">{section.links.map(link => <li key={link.href}><Link href={link.href}>{link.label}</Link></li>)}</ul>}
    </section>)}
    {cookieSettings && <CookieSettingsButton/>}
    <p>Contact: <a href="mailto:official@infirals.in">official@infirals.in</a></p>
  </article></main>;
}
