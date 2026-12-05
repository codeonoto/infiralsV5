"use client";

import { useState, type ReactNode } from "react";
import { CalendarBlankIcon, ImageIcon, LinkSimpleIcon, PlusIcon, SlidersHorizontalIcon, TrophyIcon } from "@phosphor-icons/react";
import { Tabs } from "radix-ui";
import type { Competition, CompetitionPrizePayout } from "@/lib/esports/competition";
import { competitionPayoutLabel } from "@/lib/esports/competition-listing";
import { competitionShowsTeamFlags } from "@/lib/esports/team-nationality";
import { EsportsSelect } from "../esports-select";
import { StudioDateField } from "./studio-date-field";
import { StudioEditorButton, StudioEditorCard, StudioEditorField, StudioEditorFields, StudioEditorNotice, StudioEditorTable, StudioEditorToggle } from "./studio-editor-ui";
import { CompetitionEventMasthead } from "../competition-event-masthead";
import { StudioImageField } from "./studio-image-field";
import { StudioDialog } from "./studio-dialog";
import { prizeCurrencyOptions, StudioPrizePool } from "./studio-prize-pool";
import { StudioCompetitionSources } from "./studio-competition-sources";
import { StudioEventLogoInputs } from "./studio-event-logo-fields";
import { replaceStudioArtwork } from "@/lib/esports/studio-artwork";
import navigation from "./studio-navigation-control.module.css";
import styles from "./studio-competition-details.module.css";

const detailTabs = [
  { id: "overview", label: "Overview", icon: SlidersHorizontalIcon },
  { id: "schedule", label: "Schedule & venue", icon: CalendarBlankIcon },
  { id: "prizes", label: "Prize pool", icon: TrophyIcon },
  { id: "artwork", label: "Artwork", icon: ImageIcon },
  { id: "sources", label: "Sources", icon: LinkSimpleIcon },
];

export function StudioCompetitionDetails({ event, change, onPrizeChange, sourceEditor, publication, locked, container }: {
  event: Competition; change: <K extends keyof Competition>(key: K, value: Competition[K]) => void; locked: boolean;
  onPrizeChange: (total: string | null, breakdown: NonNullable<Competition["prizeBreakdown"]>) => void;
  sourceEditor: { event: Competition; referencesReady: boolean; loadReferences: () => void; feedback: ReactNode; onChange: (next: Competition) => void };
  publication?: ReactNode;
  container: HTMLElement | null;
}) {
  const media = event.media ?? {};
  const sourceStatus = event.lifecycle?.sourceState;
  return <Tabs.Root defaultValue="overview">
    <Tabs.List className={styles.tabs} aria-label="Event details">
      {detailTabs.map(({ id, label, icon: Icon }) => <Tabs.Trigger key={id} value={id}
        className={navigation.control} data-studio-action="" data-emphasis="secondary">
        <Icon size={17} aria-hidden="true"/>{label}
      </Tabs.Trigger>)}
    </Tabs.List>
    <Tabs.Content value="overview" className={styles.panel}>
    <CompetitionEventMasthead event={event} status={event.status} studio/>
    <StudioEditorCard title="Event identity">
      <StudioEditorFields>
        <StudioEditorField label="Event name" wide><input value={event.name} maxLength={180} disabled={locked} onChange={input => change("name", input.target.value)}/></StudioEditorField>
        <EsportsSelect label="Status" value={event.status} disabled={locked} onValueChange={value => change("status", value as Competition["status"])}
          options={["unverified", "upcoming", "ongoing", "completed", "cancelled"].map(value => ({ value, label: value[0].toUpperCase() + value.slice(1) }))}/>
        <StudioEditorField label="Organizer"><input value={event.organizer ?? ""} disabled={locked} onChange={input => change("organizer", input.target.value || null)}/></StudioEditorField>
        <StudioEditorField label="Region"><input value={event.region ?? ""} maxLength={80} disabled={locked} onChange={input => change("region", input.target.value || undefined)}/></StudioEditorField>
        <StudioEditorField label="Tier"><input value={event.tier ?? ""} maxLength={60} disabled={locked} onChange={input => change("tier", input.target.value || undefined)}/></StudioEditorField>
        <StudioEditorField label="Season" hint="Use the same official season or circuit name across its events."><input value={event.season ?? ""} maxLength={80} disabled={locked} onChange={input => change("season", input.target.value || undefined)}/></StudioEditorField>
        <StudioEditorField label="Public overview" wide><textarea value={event.overview ?? ""} maxLength={1500} rows={3} disabled={locked} onChange={input => change("overview", input.target.value || undefined)}/></StudioEditorField>
      </StudioEditorFields>
      {sourceStatus && sourceStatus !== event.status && <StudioEditorNotice>
        Source status is {sourceStatus}. Studio status is {event.status}.
      </StudioEditorNotice>}
    </StudioEditorCard>
    <StudioEditorCard title="Viewer settings">
      <StudioEditorToggle label="Show team country flags" checked={competitionShowsTeamFlags(event)} disabled={locked}
        onChange={checked => change("showTeamFlags",checked)}/>
    </StudioEditorCard>
    {event.game === "ffmax" && <StudioEditorCard title="Champion Rush">
      <StudioEditorToggle label="Use Champion Rush" checked={Boolean(event.championRush)} disabled={locked}
        onChange={checked => change("championRush", checked ? { threshold:null, headstart:false } : undefined)}/>
      {event.championRush && <StudioEditorFields>
        <StudioEditorField label="Eligibility points" hint="Leave blank if the threshold has yet to be announced."><input type="number" min={1} max={1000000}
          value={event.championRush.threshold ?? ""} disabled={locked} onChange={input => change("championRush", {
            threshold:input.target.value ? input.target.valueAsNumber : null,headstart:Boolean(event.championRush?.headstart),
          })}/></StudioEditorField>
        <StudioEditorToggle label="Point Rush head-start applies" disabled={locked} checked={event.championRush.headstart}
          onChange={headstart => change("championRush", {threshold:event.championRush?.threshold ?? null,headstart})}/>
      </StudioEditorFields>}
    </StudioEditorCard>}
    {publication}
    </Tabs.Content>
    <Tabs.Content value="schedule" className={styles.panel}>
      <StudioEditorCard title="Schedule & venue">
        <StudioEditorFields>
          <StudioDateField label="Start date" value={event.startsOn ?? ""} max={event.endsOn ?? undefined} disabled={locked} onChange={value => change("startsOn", value || null)}/>
          <StudioDateField label="End date" value={event.endsOn ?? ""} min={event.startsOn ?? undefined} disabled={locked} onChange={value => change("endsOn", value || null)}/>
          <StudioEditorField label="Venue" hint="Enter the venue and city, or Online." wide><input value={event.venue ?? ""} disabled={locked} onChange={input => change("venue", input.target.value || null)}/></StudioEditorField>
        </StudioEditorFields>
      </StudioEditorCard>
    </Tabs.Content>
    <Tabs.Content value="prizes" className={styles.panel}>
      <StudioPrizePool event={event} locked={locked} container={container} onApply={onPrizeChange}/>
      <CompetitionPrizePayouts event={event} locked={locked} container={container} onChange={prizes => change("prizeBreakdown", prizes)}/>
    </Tabs.Content>
    <Tabs.Content value="artwork" className={styles.panel}>
      <StudioEditorCard title="Event logo">
        <StudioEventLogoInputs eventId={event.id} game={event.game} logo={media.logoSrc} variants={media.logoVariants}
          artwork={media.editorArtwork} disabled={locked} onChange={(logoSrc, logoVariants, editorArtwork) =>
            change("media", { ...media, logoSrc, logoVariants, editorArtwork })}/>
      </StudioEditorCard>
      <StudioEditorCard title="Event banner">
        <StudioImageField label="Banner artwork" kind="banner" eventId={event.id} game={event.game} value={media.bannerSrc}
          artwork={media.editorArtwork?.["event-banner"]} disabled={locked} onChange={(src, artwork, variants) => change("media", {
            ...media, bannerSrc: src || undefined, bannerCardSrc: src ? variants?.card : undefined,
            editorArtwork: replaceStudioArtwork(media.editorArtwork, "event-banner", artwork),
          })}/>
        <StudioEditorField label="Banner credit"><input value={media.bannerCredit ?? ""} disabled={locked} maxLength={180}
          onChange={input => change("media", { ...media, bannerCredit: input.target.value || undefined })}/></StudioEditorField>
      </StudioEditorCard>
    </Tabs.Content>
    <Tabs.Content value="sources" className={styles.panel}>
      <StudioCompetitionSources {...sourceEditor} locked={locked} container={container}/>
    </Tabs.Content>
  </Tabs.Root>;
}

function CompetitionPrizePayouts({ event, locked, container, onChange }: {
  event: Competition; locked: boolean; container: HTMLElement | null; onChange: (value: NonNullable<Competition["prizeBreakdown"]>) => void;
}) {
  const prizes = event.prizeBreakdown ?? { team:null, individual:null };
  const payouts = prizes.payouts ?? [];
  const [stageId, setStageId] = useState(payouts[0]?.stageId ?? "");
  const rows = payouts.filter(row => (row.stageId ?? "") === stageId);
  const [entry, setEntry] = useState<{ original?: number; place: string; amount: string; teamId: string; currency: string } | null>(null);
  const place = Number(entry?.place), amount = Number(entry?.amount);
  const currency = prizes.currency ?? event.prizePool?.match(/^([A-Z]{3})\b/)?.[1] ?? "";
  const valid = entry && /^[A-Z]{3}$/.test(entry.currency) && Number.isInteger(place) && place >= 1 && place <= 100 &&
    !rows.some(row => row.place === place && row.place !== entry.original) && !!entry.amount && Number.isFinite(amount) && amount >= 0 && amount <= 1e10;
  const edit = (row?: CompetitionPrizePayout) => setEntry({
    original: row?.place, place: String(row?.place ?? Math.max(0, ...rows.map(row => row.place)) + 1),
    amount: row ? String(row.amount) : "", teamId: row?.teamId ?? "", currency,
  });
  return <>
    <StudioEditorCard title="Placement payouts" actions={<StudioEditorButton emphasis="primary" disabled={locked || payouts.length >= 100} onClick={() => edit()}>
      <PlusIcon size={16} aria-hidden="true"/>Add payout</StudioEditorButton>}>
      {event.stages.length > 0 && <EsportsSelect label="Payout stage" value={stageId} onValueChange={setStageId}
        options={[{ value: "", label: "Event overall" }, ...event.stages.map(stage => ({ value: stage.id, label: stage.name }))]}/>}
      {rows.length ? <StudioEditorTable label="Placement payouts"><table>
        <thead><tr><th scope="col">Place</th><th scope="col">Team</th><th scope="col">Amount</th><th scope="col">Edit</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.place}><th scope="row">{row.place}</th>
          <td>{event.teams.find(team => team.id === row.teamId)?.name ?? "—"}</td>
          <td>{competitionPayoutLabel(row.amount, currency)}</td>
          <td><StudioEditorButton disabled={locked} onClick={() => edit(row)}>Edit payout</StudioEditorButton></td>
        </tr>)}</tbody>
        <tfoot><tr><th scope="row" colSpan={2}>Allocated</th><td colSpan={2}>{competitionPayoutLabel(rows.reduce((sum,row) => sum + row.amount,0), currency)}</td></tr></tfoot>
      </table></StudioEditorTable> : <p>No placement payouts recorded.</p>}
    </StudioEditorCard>
    {entry && <StudioDialog title={entry.original === undefined ? "Add payout" : "Edit payout"} container={container} onClose={() => setEntry(null)}
      applyLabel="Apply payout" disabled={locked || !valid} onApply={() => {
        onChange({ ...prizes, currency:entry.currency, payouts: [...payouts.filter(row => (row.stageId ?? "") !== stageId || row.place !== entry.original),
          { place, amount, teamId:entry.teamId || undefined, stageId:stageId || undefined }].sort((a,b) => a.place-b.place) });
        setEntry(null);
      }} footerActions={entry.original !== undefined && <StudioEditorButton emphasis="danger" disabled={locked} onClick={() => {
        onChange({ ...prizes, payouts:payouts.filter(row => (row.stageId ?? "") !== stageId || row.place !== entry.original) });
        setEntry(null);
      }}>Remove payout</StudioEditorButton>}>
      <StudioEditorFields>
        <StudioEditorField label="Place"><input type="number" min={1} max={100} value={entry.place} onChange={input => setEntry({...entry,place:input.target.value})}/></StudioEditorField>
        <EsportsSelect label="Currency" value={entry.currency} disabled={locked || Boolean(currency) || payouts.length > 0}
          options={currency && !prizeCurrencyOptions.some(option => option.value === currency)
            ? [{ value: currency, label: currency }, ...prizeCurrencyOptions] : prizeCurrencyOptions}
          onValueChange={value => setEntry({ ...entry, currency: value })}/>
        <StudioEditorField label="Amount"><input type="number" min={0} step="0.01" disabled={locked || !entry.currency} value={entry.amount} onChange={input => setEntry({...entry,amount:input.target.value})}/></StudioEditorField>
        <EsportsSelect label="Team" value={entry.teamId} onValueChange={teamId => setEntry({...entry,teamId})}
          options={[{value:"",label:"Awaiting team"},...event.teams.map(team => ({value:team.id,label:team.name}))]}/>
      </StudioEditorFields>
    </StudioDialog>}
  </>;
}
