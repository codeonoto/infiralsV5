import { findTeam, teamAliases } from "@/content/editorial/team-logos";
import c from "./content.module.css";

// Apply only to the local news preview. Public output never receives private asset URLs.
export function TeamText({ text, enabled = false, fullName = false }: { text: string; enabled?: boolean; fullName?: boolean }) {
  if (!enabled) return text;
  const parts = text.split(new RegExp("(\\b(?:" + teamAliases.join("|") + ")\\b)", "g"));
  return parts.map((part, index) => {
    const team = findTeam(part);
    return team ? <strong className={c.teamName} key={index} title={team.name}>{fullName ? team.name : part}</strong> : part;
  });
}
