import "server-only";
import { notFound, permanentRedirect } from "next/navigation";
import { legacyEsportsHref, type EsportsQuery } from "./section-navigation";
import { stagedEvent, stagedEventHref } from "./staged-event-server";

export async function redirectLegacyEsports(path: string, query: EsportsQuery = {}): Promise<never> {
  const detail=path.startsWith("/esports/events/") && path !== "/esports/events/preview";
  if(detail || path.includes("/preview") || path === "/esports/components") {
    if(process.env.NODE_ENV !== "development"&&(!detail||process.env.ESPORTS_STUDIO_ENABLED!=="true"))notFound();
  }
  if(detail) {
    const staged = await stagedEvent(path);
    if (staged?.kind === "hidden") notFound();
    if (staged?.kind === "redirect") permanentRedirect(stagedEventHref(staged.path, query));
    const { catalog: event } = await (await import("./studio-server")).publicStudioEvent(path.slice("/esports/events/".length));
    if(!event || event.scheduled || path !== `/esports/events/${event.slug}`)notFound();
    permanentRedirect(legacyEsportsHref(path,{...query,game:event.game}));
  }
  permanentRedirect(legacyEsportsHref(path,query));
}
