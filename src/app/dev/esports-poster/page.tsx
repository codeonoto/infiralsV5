import { notFound } from "next/navigation";
import { esportsDefault, esportsDefaultDisplay } from "@/components/esports/hub-fonts";
import { studioRepository } from "@/lib/esports/studio-server";
import { PosterPreview } from "./poster-preview";

export const metadata = { title: "Points poster design", robots: { index: false, follow: false } };

export default async function PointsPosterPreview() {
  if (process.env.NODE_ENV !== "development") notFound();
  const logos=await studioRepository()?.posterLogos()??[];
  return <main id="main" className={`${esportsDefault.variable} ${esportsDefaultDisplay.variable}`}><PosterPreview logos={logos} /></main>;
}
