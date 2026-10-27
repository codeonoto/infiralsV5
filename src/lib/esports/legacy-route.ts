import "server-only";
import { notFound, permanentRedirect } from "next/navigation";
import { legacyEsportsHref, type EsportsQuery } from "./section-navigation";

export async function redirectLegacyEsports(path: string, query: EsportsQuery = {}): Promise<never> {
  const detail=path.startsWith("/esports/events/") && path !== "/esports/events/preview";
  if(detail || path.includes("/preview") || path === "/esports/components") {
    if(process.env.NODE_ENV !== "development"&&(!detail||process.env.ESPORTS_STUDIO_ENABLED!=="true"))notFound();
  }
  if(detail) {
    const completedEsportsEvents=await (await import("./catalog-server")).completedCatalogEvents();
    const event=completedEsportsEvents.find(record=>path === `/esports/events/${record.slug}`);
    if(!event)notFound();
    permanentRedirect(legacyEsportsHref(path,{...query,game:event.game}));
  }
  permanentRedirect(legacyEsportsHref(path,query));
}
