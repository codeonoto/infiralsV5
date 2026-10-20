import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ContentPrototype } from "@/components/dev/content-c1/content-prototype";

const previewMetadata: Metadata = {
  title: "C1 content design preview",
  description: "Development-only local content preview. Nothing here is published.",
  robots: { index: false, follow: false, noarchive: true },
  alternates: { canonical: null },
  openGraph: { title: "Development-only C1 prototype", url: null, images: [] },
};

export async function generateMetadata({ params }: { params: Promise<{ view?: string[] }> }): Promise<Metadata> {
  const { view = [] } = await params;
  const host = (await headers()).get("host") ?? "";
  if (view[0] !== "local") return previewMetadata;
  const { localContentAvailable, localContentPath } = await import("@/lib/dev/content-local-access");
  const path = "/" + view.slice(1).join("/");
  if (!localContentAvailable(host) || !localContentPath(path)) notFound();
  const { contentRecords } = await import("@/content/editorial/records");
  const record = contentRecords.find(item => item.canonicalPath === path);
  const title = record?.title ?? (path.startsWith("/guides") ? "Guides" : "Gaming news & updates");
  return { title, description: record?.summary ?? "Minecraft, gaming creators and esports on INFIRALS.", robots: { index: false, follow: false, noarchive: true }, alternates: { canonical: null }, openGraph: { title, url: null, images: [] } };
}

export default async function Page({ params }: { params: Promise<{ view?: string[] }> }) {
  const host = (await headers()).get("host") ?? "";
  if (process.env.NODE_ENV !== "development" || !/^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(host)) notFound();
  const view = (await params).view?.join("/") ?? "guides";
  if (view.startsWith("local/")) {
    const { LocalContentSite } = await import("@/components/dev/content-c2/local-site");
    return <LocalContentSite path={"/" + view.split("/").slice(1).join("/")} host={host} />;
  }
  if (view === "review" || view.startsWith("review/")) {
    const parts = view.split("/");
    if (parts.length > 2) notFound();
    const { DraftReview } = await import("@/components/dev/content-c2/draft-review");
    return <DraftReview id={parts[1]} host={host} />;
  }
  if (view === "foundation" || view.startsWith("foundation/")) {
    const { FoundationPreview } = await import("@/components/dev/content-c2/preview");
    return <FoundationPreview segments={view.split("/").slice(1)} />;
  }
  if (!["guides", "minecraft", "guide", "news", "roundup"].includes(view)) notFound();
  return <ContentPrototype view={view} />;
}


