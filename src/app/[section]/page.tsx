import type { Metadata } from "next";
import { searchPageMetadata } from "@/lib/metadata";
import { notFound } from "next/navigation";
import { StoreComingSoon } from "@/components/store/store-coming-soon";
import { XstudioDetails } from "@/components/xstudio/xstudio-details";
import { CompanyMotion } from "@/components/company/company-motion";
import "../store/store.css";

const platforms = {
  xstudios: {
    name: "xStudio",
    image: "/assets/platforms/xstudio-teddy.webp",
    alt: "INFIRALS creative teddy with headphones, drawing tablet and stylus, wearing the embroidered brand logo.",
    headline: ["Your next creation.", "Coming soon."] as [string, string],
    marker: "make something!",
    description: "xStudio, the planned INFIRALS creative-services platform, is coming soon. Follow the community for updates.",
  },
  xskills: {
    name: "xSkills",
    image: "/assets/platforms/xskills-teddy.webp",
    alt: "INFIRALS learning teddy with clear glasses, an open notebook and pencil, wearing the embroidered brand logo.",
    headline: ["Your next skill.", "Coming soon."] as [string, string],
    marker: "stay curious!",
    description: "xSkills, the planned INFIRALS learning platform, is coming soon. Follow the community for updates.",
  },
};

function platformFor(section: string) {
  if (section === "xstudios" || section === "xskills") return platforms[section];
  return null;
}

export function generateStaticParams() {
  return Object.keys(platforms).map(section => ({ section }));
}

export async function generateMetadata({ params }: { params: Promise<{ section: string }> }): Promise<Metadata> {
  const { section } = await params;
  const platform = platformFor(section);
  if (!platform) notFound();
  return searchPageMetadata(`/${section}`);
}

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const platform = platformFor((await params).section);
  if (!platform) notFound();
  return (
    <main id="main" className="store-page platform-coming-soon">
      {platform.name === "xStudio" ? (
        <CompanyMotion forceMotion={false} chapterScroll={0.08} chapterScrub={true} pinUntilCovered>
          <div data-company-hero><StoreComingSoon key={platform.name} content={platform} coveredBy="[data-xstudio-chapter]" /></div>
          <XstudioDetails />
        </CompanyMotion>
      ) : <StoreComingSoon key={platform.name} content={platform} />}
    </main>
  );
}
