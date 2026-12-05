import { EsportsArtworkImage } from "./esports-artwork-image";
import { EsportsImageCredit } from "./esports-image-credit";
import styles from "./esports-front-page.module.css";

export function FrontPageImage({ src, sizes, priority = false, contain, position, credit }: {
  src: string; sizes: string; priority?: boolean; contain?: boolean; position?: string; credit?: string;
}) {
  return <span className={styles.media} data-contain={contain || undefined}>
    <EsportsArtworkImage src={src} alt="" fill sizes={sizes}
      loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined}
      style={{ objectPosition: position }} />
    {credit && <EsportsImageCredit credit={credit} />}
  </span>;
}
