"use client";

import Image from "next/image";
import { createContext, useContext, type ReactNode } from "react";
import { normalizeTeamCountry, teamCountryName } from "@/lib/esports/team-nationality";
import styles from "./team-nationality-flag.module.css";

const FlagScope = createContext<boolean | undefined>(undefined);
export function TeamFlagScope({ visible, children }: { visible:boolean; children:ReactNode }) {
  return <FlagScope value={visible}>{children}</FlagScope>;
}

export const useTeamFlagVisibility = () => useContext(FlagScope);

export function TeamNationalityFlag({ countryCode, visible }: { countryCode?: string; visible?: boolean }) {
  const enabled = useTeamFlagVisibility();
  const country = normalizeTeamCountry(countryCode);
  if (!(visible ?? enabled) || !country) return null;
  return <Image className={styles.flag} data-team-flag={country} src={`/assets/emoji/flags/${country.toLowerCase()}.svg`} width={24} height={18} alt={teamCountryName(country)} title={teamCountryName(country)} unoptimized />;
}
