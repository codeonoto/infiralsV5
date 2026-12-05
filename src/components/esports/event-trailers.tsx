"use client";

import { useState } from "react";
import { BroadcastIcon } from "@phosphor-icons/react";
import type { EventTrailer } from "@/lib/esports/types";
import { broadcastEmbed } from "@/lib/esports/broadcast-embed";
import { youtubeVideoId } from "@/lib/esports/youtube";
import { EsportsEditorialLink } from "./esports-editorial-link";
import { EsportsSelect } from "./esports-select";
import { EventOverviewPanel } from "./event-overview-section";
import live from "./bgmi-live-feed.module.css";
import feed from "./battle-royale-live-feed.module.css";
import s from "./competition-event-layout.module.css";

export function EventTrailers({ event }: { event: { name: string; trailers?: EventTrailer[]; trailerUrl?: string } }) {
  const [selected,setSelected] = useState("");
  const legacy = event.trailerUrl ? youtubeVideoId(event.trailerUrl) : null;
  const trailers = event.trailers?.filter(trailer => /^[\w-]{11}$/.test(trailer.videoId)) ?? [];
  const choices = trailers.length ? trailers : legacy ? [{
    id:"legacy", videoId:legacy, title:`${event.name} trailer`, language:"", channelName:"",
  }] : [];
  const active = choices.find(trailer => trailer.id === selected) ?? choices[0];
  if (!active) return null;
  const url = `https://www.youtube.com/watch?v=${active.videoId}`;
  const embed = broadcastEmbed(url);
  return <EventOverviewPanel title="Event trailer" action={choices.length > 1 ? <div className={feed.broadcastPicker}>
    <EsportsSelect label="Trailer" menuAppearance="profile" value={active.id} onValueChange={setSelected}
      options={choices.map(trailer => ({value:trailer.id,label:[trailer.language,trailer.title].filter(Boolean).join(" · ")}))}/>
  </div> : undefined}>
    <div className={s.trailer}>
      {embed && <div className={live.player}><iframe key={active.videoId} src={embed.src} title={active.title}
        loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/></div>}
      <footer className={`${live.broadcastFooter} ${feed.streamFooter}`}>
        <span className={feed.streamTitle}><strong>{active.title}</strong>
          {active.channelName && <small className={feed.feedTag}><BroadcastIcon size={13} aria-hidden="true"/>{active.channelName}</small>}
        </span>
        <EsportsEditorialLink href={url} newTab>Open on YouTube</EsportsEditorialLink>
      </footer>
    </div>
  </EventOverviewPanel>;
}
