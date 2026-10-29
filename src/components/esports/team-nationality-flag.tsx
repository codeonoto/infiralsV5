"use client";

import Image from "next/image";
import { createContext, useContext, type ReactNode } from "react";
import { normalizeTeamCountry, showTeamFlags, teamCountryName } from "@/lib/esports/team-nationality";
import styles from "./team-nationality-flag.module.css";

const FlagScope = createContext(false);
export function TeamFlagScope({ teams, children }: { teams: readonly { countryCode?: string }[]; children: ReactNode }) {
  return <FlagScope value={showTeamFlags(teams)}>{children}</FlagScope>;
}

export function TeamNationalityFlag({ countryCode, visible }: { countryCode?: string; visible?: boolean }) {
  const enabled = useContext(FlagScope);
  const country = normalizeTeamCountry(countryCode);
  if (!(visible ?? enabled) || !country) return null;
  return <Image className={styles.flag} src={`/assets/emoji/flags/${country.toLowerCase()}.svg`} width={24} height={18} alt={teamCountryName(country)} title={teamCountryName(country)} unoptimized />;
}
