"use client";

import { useState } from "react";
import Image from "next/image";
import { Trophy } from "@phosphor-icons/react";
import type { LibraryGame } from "./profile-games-model";
import rankIcons from "@/content/profile-rank-icons.json";
import {gameRankSystem} from "@/lib/member-profile/game-rank-system.mjs";

export function ProfileRankBadge({ game, rank, size = 34 }: { game: LibraryGame; rank: string; size?: number }) {
  const system = gameRankSystem(game);
  const [failedUrl, setFailedUrl] = useState("");
  const icons = (rankIcons as Record<string,Record<string,string>>)[system] ?? {};
  const url = icons[rank] ?? icons[rank.toLowerCase()];
  return url && failedUrl !== url ? <Image src={url} alt={`${rank} rank badge`} width={size} height={size} unoptimized onError={() => setFailedUrl(url)} style={{ objectFit: "contain", flexShrink: 0 }} /> : <Trophy size={size} aria-hidden="true" />;
}
