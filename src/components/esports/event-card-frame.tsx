"use client";

import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";
import { ArrowUpRightIcon, ArrowsLeftRightIcon, BuildingsIcon, CalendarBlankIcon, MapPinIcon, UsersThreeIcon } from "@phosphor-icons/react";
import { esportsGames, type GameId } from "@/lib/esports/types";
import { formatEsportsDate } from "@/lib/esports/date-time";
import { competitionInrQuote, convertedCompetitionPrize } from "@/lib/esports/competition-prizes";
import type { Competition } from "@/lib/esports/competition";
import { EventArtworkCredit } from "./esports-image-credit";
import { EsportsTooltip } from "./esports-tooltip";
import { EsportsArtworkImage } from "./esports-artwork-image";
import { EventLogo } from "./event-logo";
import { TrophyImage } from "./trophy-image";
import s from "./event-card-frame.module.css";

type Artwork = {
  src: string;
  kind?: "photo" | "logo";
  background?: string;
  variants?: { light:string; dark:string };
  credit?: string;
  creditSource?: string;
  alt?: string;
};

export function EventCardFrame({ id, href, game, name, dates, statusNote, tags, organizer, venue, teams, teamLabel = "Participating teams",
  prize, prizeData, artwork, customArtwork, children }: {
  id: string; href: string; game: GameId; name: string; dates: string; statusNote?: string;
  tags: ReactNode; organizer?: string | null; venue?: string | null; teams?: number; teamLabel?: string;
  prize?: string | null; prizeData?: Pick<Competition,"prizePool" | "prizeBreakdown">;
  artwork?: Artwork; customArtwork?: ReactNode; children?: ReactNode;
}) {
  const [showInr, setShowInr] = useState(false);
  const quote = prizeData ? competitionInrQuote(prizeData) : null;
  const inr = prizeData && convertedCompetitionPrize(prizeData.prizePool,quote);
  const targetCurrency = showInr ? quote?.currency : "INR";
  const label = esportsGames.find(item => item.id === game)?.label;
  const style = { "--event-artwork-background": artwork?.background } as CSSProperties;
  const imageSizes = "(max-width: 1000px) 94vw, 50vw";
  return <article className={s.card} id={id} data-event-list-card>
    <div className={s.visual}>
      <div key={artwork?.src} className={s.artwork} data-kind={artwork?.kind} data-composed={customArtwork ? "" : undefined} style={style}>
        {customArtwork ?? (artwork?.kind === "photo"
          ? <EsportsArtworkImage src={artwork.src} alt={artwork.alt ?? ""} width={1440} height={810} sizes={imageSizes}
            onArtworkLoad={image => image.parentElement?.style.setProperty("--event-artwork-fill", `url(${JSON.stringify(image.currentSrc || image.src)})`)}/>
          : artwork ? <EventLogo src={artwork.src} variants={artwork.variants} alt={artwork.alt ?? ""}
            width={1440} height={810} sizes={imageSizes}/> : <span>{name}</span>)}
      </div>
      {artwork?.credit && <EventArtworkCredit credit={artwork.credit} source={artwork.creditSource}/>}
    </div>
    <div className={s.body}>
      <header className={s.identity}>
        <p className={s.game}>{label}</p>
        <h3><Link className={s.eventLink} href={href} prefetch={false}>{name}</Link></h3>
        <div className={s.context}>
          {tags}
          <span className={s.date}><CalendarBlankIcon size={15} aria-hidden="true"/>{dates}</span>
        </div>
        {statusNote && <p className={s.note}>{statusNote}</p>}
      </header>
      {organizer && <div className={s.organizer}>
        <BuildingsIcon weight="duotone" size={23} aria-hidden="true"/>
        <div><span>Organised by</span><strong>{organizer}</strong></div>
      </div>}
      <dl className={s.facts}>
        <div className={s.venue}><dt><MapPinIcon weight="duotone" size={19} aria-hidden="true"/>Venue</dt><dd>{venue || "To be confirmed"}</dd></div>
        <div><dt><UsersThreeIcon weight="duotone" size={19} aria-hidden="true"/>{teamLabel}</dt>
          <dd>{teams ? <strong>{teams.toLocaleString("en-IN")}</strong> : "To be confirmed"}</dd></div>
        <div className={s.prize}>
          <dt className={s.prizeHeading}>
            <span><TrophyImage size={19}/>Prize pool</span>
            {inr && quote && <EsportsTooltip content={showInr
              ? `Show ${targetCurrency}. INR rate from ${formatEsportsDate(quote.date)}.`
              : "Show prize in INR"}>
              <button className={s.currency} type="button" onClick={() => setShowInr(current => !current)}
                aria-label={`Show ${targetCurrency}`} aria-pressed={showInr}>
                <ArrowsLeftRightIcon size={13} aria-hidden="true"/>{targetCurrency}
              </button>
            </EsportsTooltip>}
          </dt>
          <dd aria-live="polite">{showInr && inr
            ? <><span className={s.approximation}>≈</span>{" "}{inr.slice(2)}</>
            : prize || "To be confirmed"}</dd>
        </div>
      </dl>
      {children && <div className={s.results}>{children}</div>}
      <div className={s.footer} aria-hidden="true"><span>View event</span><ArrowUpRightIcon size={17}/></div>
    </div>
  </article>;
}
