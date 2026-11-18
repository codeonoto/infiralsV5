import type {CSSProperties} from "react";
import Image from "next/image";
import { EsportsArtworkImage } from "./esports-artwork-image";
import styles from "./event-logo.module.css";
export function EventLogo({src,variants,alt="",width,height,style,sizes,eager}:{src:string;variants?:{light:string;dark:string};alt?:string;width:number;height:number;style?:CSSProperties;unoptimized?:boolean;sizes?:string;eager?:boolean}) {
  if (!variants && sizes) return <EsportsArtworkImage src={src} alt={alt} width={width} height={height} style={style}
    sizes={sizes} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} />;
  if(!variants)return <Image src={src} alt={alt} width={width} height={height} style={style} unoptimized/>;
  return <span className={styles.logo}><Image className={styles.light} src={variants.light||src} alt={alt} width={width} height={height} style={style} unoptimized/><Image className={styles.dark} src={variants.dark||src} alt={alt} width={width} height={height} style={style} unoptimized/></span>;
}
