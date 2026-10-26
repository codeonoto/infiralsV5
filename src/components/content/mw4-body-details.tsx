import { Fragment } from "react";
import { PlaystationColorPngLogoIcon, XboxColorPngLogoIcon } from "@/components/brand-icons";
import type { PublicArticle } from "@/lib/content/types";
import { ArticleText } from "./article-text";
import type { ContentSlots } from "./blocks";
import styles from "./content.module.css";

export function mw4BodySlots(article: PublicArticle): ContentSlots {
  const replace: NonNullable<ContentSlots["replace"]> = {};
  article.body.forEach((block, index) => {
    if (block.type !== "paragraph") return;
    const text = block.text.map(part => part.text).join("");
    if (!text.startsWith("The announced platforms are ")) return;
    replace[index] = <p>{text.split(/(PlayStation 5|Xbox Series X\|S|Xbox on PC)/g).map((part, partIndex) => {
      const platform = part === "PlayStation 5" || part === "Xbox Series X|S" || part === "Xbox on PC";
      return platform ? <span className={styles.platformName} key={partIndex}>{part === "PlayStation 5" ? <PlaystationColorPngLogoIcon /> : <XboxColorPngLogoIcon />}<ArticleText text={part} /></span> : <Fragment key={partIndex}><ArticleText text={part} /></Fragment>;
    })}</p>;
  });
  return { replace };
}
