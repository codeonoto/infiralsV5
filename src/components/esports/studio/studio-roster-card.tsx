"use client";

import { UsersThreeIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import type { EventRosterMember } from "@/lib/esports/types";
import { EventRoster } from "../event-archive";
import { EsportsArtworkImage } from "../esports-artwork-image";
import styles from "./studio-editor-ui.module.css";

export function StudioRosterCard({ name, code, logo, background, players, badge, actions }: {
  name: string; code?: string; logo?: string; background?: string; players: EventRosterMember[];
  badge?: ReactNode; actions: ReactNode;
}) {
  return <article className={styles.rosterCard} aria-label={name}>
    <header>{badge}<span className={styles.rosterLogo} style={{ background }}>
      {logo ? <EsportsArtworkImage src={logo} alt="" width={56} height={56}/> : <UsersThreeIcon size={24} aria-hidden="true"/>}
    </span><div><h4 title={name}>{name}</h4>{code && <span>{code}</span>}</div></header>
    <div>{players.length ? <EventRoster players={players}/> : <p>No roster recorded.</p>}</div>
    <footer>{actions}</footer>
  </article>;
}
