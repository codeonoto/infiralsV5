"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import c from "./content.module.css";

export function CodeBlock({ caption, language, text }: { caption: string; language: string; text: string }) {
  const [status, setStatus] = useState<"idle" | "copying" | "copied" | "error">("idle");
  async function copy() {
    setStatus("copying");
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  }
  const Icon = status === "copied" ? CheckIcon : CopyIcon;
  return <figure className={c.codeBlock}>
    <figcaption><span>{caption || language}</span><button type="button" onClick={copy} disabled={status === "copying"} aria-label={"Copy: " + (caption || language)}><Icon size={16} aria-hidden="true" />{status === "copied" ? "Copied" : "Copy"}</button></figcaption>
    <pre tabIndex={0} aria-label={language + " code, horizontally scrollable"}><code>{text}</code></pre>
    <span className={status === "error" ? c.copyError : c.copyStatus} role="status" aria-live="polite">{status === "error" ? "Couldn't copy. Select the code and copy it." : status === "copied" ? "Copied to clipboard." : ""}</span>
  </figure>;
}
