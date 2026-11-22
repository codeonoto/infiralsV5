"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { XIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { privacyDocument, termsDocument } from "@/content/legal";
import { notify } from "@/components/ui/site-toaster";

type Policy = "terms" | "privacy";

export function LegalPolicyDialog({ policy }: { policy: Policy }) {
  const [current, setCurrent] = useState(policy);
  const readingArea = useRef<HTMLDivElement>(null);
  const document = current === "terms" ? termsDocument : privacyDocument;
  const title = current === "terms" ? "Terms of Service" : "Privacy Policy";
  useEffect(() => { readingArea.current?.scrollTo({ top: 0 }); }, [current]);
  return <Dialog.Root onOpenChange={open => {
    if (open) {
      setCurrent(policy);
      notify.dismiss("auth-error");
      notify.dismiss("auth-validation");
    }
  }}>
    <Dialog.Trigger type="button" className="accounts-policy-link">{policy === "terms" ? "Terms of Service" : "Privacy Policy"}</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="privacy-overlay" />
      <Dialog.Content className="privacy-dialog accounts-policy-dialog">
        <header className="accounts-policy-header">
          <p className="privacy-eyebrow">INFIRALS · WEBSITE POLICIES</p>
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description>Read the policy below. Closing this window does not accept it.</Dialog.Description>
          <Dialog.Close type="button" className="cookie-close privacy-dialog-close" aria-label="Close policy"><XIcon size={24} aria-hidden="true" /></Dialog.Close>
        </header>
        <div ref={readingArea} className="accounts-policy-reading" tabIndex={0} role="region" aria-label={`${title} content`}>
          {document.updatedAt && <p className="accounts-policy-date">Updated <time dateTime={document.updatedAt}>{new Date(`${document.updatedAt}T00:00:00Z`).toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" })}</time></p>}
          {document.introduction.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          {document.sections.map((section, index) => <section key={`${current}-${section.id}`}>
            <h3>{index + 1}. {section.title}</h3>
            {section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
            {section.bullets && <ul>{section.bullets.map(bullet => <li key={bullet}>{bullet}</li>)}</ul>}
            {section.links && <ul>{section.links.map(link => <li key={link.href}>{link.href === "/terms" || link.href === "/privacy" ? <button type="button" className="accounts-policy-link" onClick={() => setCurrent(link.href === "/terms" ? "terms" : "privacy")}>{link.label}</button> : <a href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>}</li>)}</ul>}
          </section>)}
        </div>
        <footer className="accounts-policy-footer"><Dialog.Close type="button" className="privacy-primary">Back to sign up</Dialog.Close></footer>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
