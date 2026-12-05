"use client";

import type { CSSProperties } from "react";
import { ArrowClockwiseIcon, SealCheckIcon, XCircleIcon } from "@phosphor-icons/react";
import { standingOutcomeColor, type StandingOutcome } from "@/lib/esports/standings-context";
import s from "./standing-outcome-badge.module.css";

const outcomeIcons = { advance:SealCheckIcon, "second-chance":ArrowClockwiseIcon, eliminated:XCircleIcon };

export function StandingOutcomeBadge({ outcome }: {outcome:StandingOutcome}) {
  const Icon = outcomeIcons[outcome.tone];
  return <span className={s.badge} data-standing-badge={outcome.tone} title={outcome.label}
    style={{"--standing-outcome":standingOutcomeColor(outcome)} as CSSProperties}>
    <Icon size={13} weight="bold" aria-hidden="true"/>
    <span>{outcome.label}</span>
  </span>;
}
