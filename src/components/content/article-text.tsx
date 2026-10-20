import { Fragment } from "react";
import { articleInlineParts } from "@/lib/content/inline-code.mjs";
import { TeamText } from "./team-text";
import s from "./article-text.module.css";
export function ArticleText({ text, teams = false }: { text: string; teams?: boolean }) {
  return articleInlineParts(text).map((part, index) => part.code
    ? <code className={s.inline} key={index}>{part.text}</code>
    : <Fragment key={index}><TeamText text={part.text} enabled={teams} /></Fragment>);
}
