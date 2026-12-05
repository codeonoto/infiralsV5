"use client";

import { useState } from "react";
import { PencilSimpleIcon, PlusIcon } from "@phosphor-icons/react";
import type { Competition, CompetitionTeam } from "@/lib/esports/competition";
import { competitionRoster } from "@/lib/esports/competition-roster";
import { competitionShowsTeamFlags } from "@/lib/esports/team-nationality";
import { studioImageBackgrounds, type StudioArtwork } from "@/lib/esports/studio-artwork";
import { EsportsCountryPicker } from "../esports-country-picker";
import { TeamNationalityFlag } from "../team-nationality-flag";
import { EsportsSelect } from "../esports-select";
import { StudioDialog } from "./studio-dialog";
import { StudioEditorButton, StudioEditorCard, StudioEditorCardGrid, StudioEditorField, StudioEditorFields, StudioEditorToggle } from "./studio-editor-ui";
import { StudioImageField } from "./studio-image-field";
import { StudioRosterCard } from "./studio-roster-card";
import styles from "./studio-editor-ui.module.css";

export function CompetitionTeams({ event, busy, container, onApply }: {
  event: Competition; busy: boolean; container: HTMLElement | null; onApply: (team: CompetitionTeam, logo: string, artwork?: StudioArtwork) => void;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<{ team?: CompetitionTeam } | null>(null);
  const visible = event.teams.filter(team => [team.name, team.code, ...team.roster.map(player => player.name)]
    .some(value => value?.toLowerCase().includes(query.trim().toLowerCase())));
  return <>
    <StudioEditorCard title="Registered teams" actions={<StudioEditorButton emphasis="primary" disabled={busy} onClick={() => setSelected({})}><PlusIcon size={16} aria-hidden="true"/>Add team</StudioEditorButton>}>
      <StudioEditorField label="Search teams or players"><input type="search" value={query} onChange={input => setQuery(input.target.value)}/></StudioEditorField>
      <p aria-live="polite">{visible.length} of {event.teams.length} teams</p>
    </StudioEditorCard>
    {visible.length ? <StudioEditorCardGrid>{visible.map(team => <StudioRosterCard key={team.id} name={team.name}
      code={team.code} logo={event.media?.teamLogos?.[team.id]} players={competitionRoster(team)}
      badge={<TeamNationalityFlag countryCode={team.countryCode} visible={competitionShowsTeamFlags(event)}/>}
      actions={<StudioEditorButton disabled={busy} aria-label={`Edit ${team.name}`} onClick={() => setSelected({ team })}>
        <PencilSimpleIcon size={16} aria-hidden="true"/>Edit team
      </StudioEditorButton>}/>)}</StudioEditorCardGrid> : <StudioEditorCard><p>{event.teams.length ? "No teams match your search." : "Add the teams taking part in this event."}</p></StudioEditorCard>}
    {selected && <TeamDialog event={event} team={selected.team} container={container} busy={busy} onClose={() => setSelected(null)} onApply={onApply}/>}
  </>;
}

const roles = ["Player", "Starter", "Assaulter", "Support", "Sniper", "Substitute", "Coach", "Analyst", "Manager"];

function TeamDialog({ event, team, container, busy, onClose, onApply }: {
  event: Competition; team?: CompetitionTeam; container: HTMLElement | null; busy: boolean;
  onClose: () => void; onApply: (team: CompetitionTeam, logo: string, artwork?: StudioArtwork) => void;
}) {
  const [working, setWorking] = useState<CompetitionTeam>(() => team ? { ...team, roster: competitionRoster(team) } : { id: crypto.randomUUID(), name: "", roster: [] });
  const [logo, setLogo] = useState(team ? event.media?.teamLogos?.[team.id] ?? "" : "");
  const [artwork, setArtwork] = useState(team ? event.media?.editorArtwork?.["team-" + team.id] : undefined);
  const roster = competitionRoster(working);
  const [editing, setEditing] = useState<ReturnType<typeof competitionRoster>[number] | null>(null);
  const update = (values: Partial<CompetitionTeam>) => setWorking(old => ({ ...old, ...values }));

  return <StudioDialog title={team ? `Edit team · ${team.name}` : "Add team"} container={container} onClose={onClose}
    disabled={busy || !working.name.trim()} applyLabel={team ? "Apply team" : "Add team"} onApply={() => {
      onApply({ ...working, name: working.name.trim(), code: working.code?.trim() || undefined,
        qualification: working.qualification?.trim() || undefined }, logo, artwork);
      onClose();
    }}>
    <StudioEditorCard title="Team identity"><StudioEditorFields>
      <StudioEditorField label="Team name"><input value={working.name} maxLength={180} onChange={input => update({ name: input.target.value })}/></StudioEditorField>
      <StudioEditorField label="Short code" hint="Optional abbreviation for scorecards."><input value={working.code ?? ""} maxLength={12} onChange={input => update({ code: input.target.value })}/></StudioEditorField>
      <EsportsCountryPicker value={working.countryCode} onChange={countryCode => update({countryCode})}/>
      <StudioEditorField label="Qualification route" hint="Published entry path, if confirmed by the event source."><input value={working.qualification ?? ""} maxLength={180} onChange={input => update({ qualification: input.target.value })}/></StudioEditorField>
    </StudioEditorFields></StudioEditorCard>
    <StudioEditorCard title="Team artwork"><StudioImageField label="Team logo" value={logo} eventId={event.id} game={event.game}
      artwork={artwork} background={working.logoBackground} disabled={busy} onChange={(src, image) => {
        setLogo(src); setArtwork(image);
        update({ logoBackground: image ? studioImageBackgrounds[image.views.logo?.background ?? "none"] : undefined });
      }}/></StudioEditorCard>
    <StudioEditorCard title="Players & staff" actions={<StudioEditorButton onClick={() => setEditing({ id: crypto.randomUUID(), name: "", role: "Player", isIgl: false, isStaff: false })}><PlusIcon size={16} aria-hidden="true"/>Add member</StudioEditorButton>}>
      {roster.length ? <ul className={styles.rosterMembers}>{roster.map(player => <li key={player.id} data-igl={player.isIgl || undefined}>
        <span><strong>{player.name}</strong> · {player.isIgl ? "IGL" : player.role}</span>
        <StudioEditorButton onClick={() => setEditing(player)} aria-label={`Edit ${player.name}`}>Edit member</StudioEditorButton>
      </li>)}</ul> : <p>No players or staff added.</p>}
    </StudioEditorCard>
    {editing && <StudioDialog title={roster.some(player => player.id === editing.id) ? "Edit roster member" : "Add roster member"} layer="nested" container={container}
      onClose={() => setEditing(null)} disabled={!editing.name.trim()} applyLabel="Apply member" onApply={() => {
        const next = { ...editing, name: editing.name.trim() };
        const members = roster.map(player => player.id === next.id ? next : next.isIgl ? { ...player, isIgl: false } : player);
        update({ roster: members.some(player => player.id === next.id) ? members : [...members, next] });
        setEditing(null);
      }}>
      <StudioEditorCard title="Member details">
        <StudioEditorFields>
          <StudioEditorField label="Member name"><input value={editing.name} maxLength={180} onChange={input => setEditing({ ...editing, name: input.target.value })}/></StudioEditorField>
          <EsportsSelect label="Role" value={editing.role} options={[...new Set([editing.role, ...roles])].map(value => ({ value, label: value }))} onValueChange={role => {
            const isStaff = ["Coach", "Analyst", "Manager"].includes(role);
            setEditing({ ...editing, role, isStaff, isIgl: !isStaff && editing.isIgl });
          }}/>
        </StudioEditorFields>
        {!editing.isStaff && <StudioEditorToggle label="In-game leader (IGL)" checked={editing.isIgl} onChange={isIgl => setEditing({ ...editing, isIgl })}/>}
      </StudioEditorCard>
    </StudioDialog>}
  </StudioDialog>;
}
