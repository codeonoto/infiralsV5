"use client";

import { useEffect, useId, useState } from "react";
import { ThumbsDownIcon, ThumbsUpIcon } from "@phosphor-icons/react";
import { notify } from "@/components/ui/site-toaster";
import s from "./article-feedback.module.css";

type Answer = "yes" | "no" | null;
type Feedback = { answer: Answer; csrfToken: string };
async function readFeedback(endpoint: string, signal?: AbortSignal): Promise<Feedback> {
  const response = await fetch(endpoint, { credentials: "same-origin", cache: "no-store", signal });
  const data = await response.json();
  if (!response.ok || ![null, "yes", "no"].includes(data.answer) || typeof data.csrfToken !== "string") throw new Error("Unavailable feedback");
  return data;
}

export function ArticleFeedback({ articleId }: { articleId: string }) {
  const label = useId();
  const [answer, setAnswer] = useState<Answer>(null);
  const [csrfToken, setCsrfToken] = useState("");
  const [state, setState] = useState<"loading" | "ready" | "saving" | "unavailable">("loading");
  const toastOptions = { id: "article-feedback-" + articleId };
  const endpoint = "/api/content-feedback/" + encodeURIComponent(articleId);

  useEffect(() => {
    const controller = new AbortController();
    void readFeedback(endpoint, controller.signal).then(data => {
      if (controller.signal.aborted) return;
      setAnswer(data.answer);
      setCsrfToken(data.csrfToken);
      setState("ready");
    }).catch(() => {
      if (controller.signal.aborted) return;
      setState("unavailable");
      notify.error("Feedback is unavailable right now.", { id: "article-feedback-" + articleId });
    });
    return () => controller.abort();
  }, [endpoint, articleId]);

  async function reload() {
    setState("loading");
    try {
      const data = await readFeedback(endpoint);
      setAnswer(data.answer);
      setCsrfToken(data.csrfToken);
      setState("ready");
      return true;
    } catch {
      setState("unavailable");
      notify.error("Feedback is unavailable right now.", toastOptions);
      return false;
    }
  }

  async function vote(value: Exclude<Answer, null>) {
    if (state !== "ready") return;
    const next = answer === value ? null : value;
    setState("saving");
    try {
      const response = await fetch(endpoint, {
        method: "PUT",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer: next, csrfToken }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 409 || response.status === 403) {
          if (await reload()) notify.info("Choose your answer again.", toastOptions);
          return;
        }
        setState("ready");
        notify.error(response.status === 429 ? "Please wait a minute before changing your answer again." : "Could not save your feedback. Try again.", toastOptions);
        return;
      }
      if (![null, "yes", "no"].includes(data.answer)) throw new Error("Invalid feedback");
      setAnswer(data.answer);
      setState("ready");
      notify.success(data.answer === null ? "Your feedback was removed." : "Thanks for your feedback.", toastOptions);
    } catch {
      setState("ready");
      notify.error("Could not save your feedback. Try again.", toastOptions);
    }
  }

  return <section className={s.feedback} aria-labelledby={label}>
    <h2 id={label}>Was this article helpful?</h2>
    <div className={s.controls} role="group" aria-label="Article feedback" aria-busy={state === "saving" || state === "loading"}>
      <button type="button" aria-label="Yes" aria-pressed={answer === "yes"} disabled={state !== "ready"} onClick={() => void vote("yes")}>Yes<span><ThumbsUpIcon size={18} weight={answer === "yes" ? "fill" : "regular"} aria-hidden="true" /></span></button>
      <button type="button" aria-label="No" aria-pressed={answer === "no"} disabled={state !== "ready"} onClick={() => void vote("no")}>No<span><ThumbsDownIcon size={18} weight={answer === "no" ? "fill" : "regular"} aria-hidden="true" /></span></button>
      {state === "unavailable" && <button type="button" onClick={() => void reload()}>Try again</button>}
    </div>
  </section>;
}
