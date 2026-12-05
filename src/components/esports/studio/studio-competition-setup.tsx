"use client";

import { useState } from "react";
import { CheckIcon } from "@phosphor-icons/react";
import { competitionScoringGroup, validCompetitionScoring } from "@/lib/esports/competition-scoring.mjs";
import { esportsDateTimeInput } from "@/lib/esports/date-time";
import { competitionSourceOptions } from "@/lib/esports/competition-source-management";
import { competitionSeriesScoreIssues } from "@/lib/esports/competition-validation.mjs";
import { standingRouteBadge } from "@/lib/esports/standings-context";
import { validIsoDay } from "@/lib/esports/studio-calendar";
import type { Competition, CompetitionFixture, CompetitionSeries, CompetitionStage } from "@/lib/esports/competition";
import { EsportsSelect } from "../esports-select";
import { StudioDateField } from "./studio-date-field";
import { StudioDialog } from "./studio-dialog";
import { StudioEditorButton, StudioEditorCard, StudioEditorField, StudioEditorFields, StudioEditorNotice, StudioEditorToggle } from "./studio-editor-ui";
import { StudioScoringPresets } from "./studio-scoring-presets";
import { StudioOutcomeColor } from "./studio-outcome-colors";
import s from "./studio-competition-editor.module.css";

type DialogProps = { event: Competition; container: HTMLElement | null; onClose: () => void };
const tieLabels = { wins: "Wins", eliminations: "Eliminations", placementPoints: "Placement points", lastMatchPlacement: "Last match placement" } as const;
type Tie = keyof typeof tieLabels;
const availableTieBreakers = Object.keys(tieLabels) as Tie[];
const defaultTieOrder: Tie[] = ["wins", "eliminations", "placementPoints"];
const stageFormats = {
  "battle-royale": ["Battle royale", "Squad", "Duo", "Solo", "Group stage", "Round robin", "Points race", "Smash rule", "Champion Rush"],
  tactical: ["Single elimination", "Double elimination", "Round robin", "Swiss system", "Group stage", "Best of 1", "Best of 3", "Best of 5"],
  codm: ["Single elimination", "Double elimination", "Round robin", "Swiss system", "Group stage", "Best of 3", "Best of 5", "Best of 7"],
};

function StageTeamPicker({ teams, selected, label, onChange }: {
  teams: Competition["teams"]; selected: string[]; label: string; onChange: (ids: string[]) => void;
}) {
  const [search, setSearch] = useState("");
  const active = new Set(selected);
  const query = search.trim().toLowerCase();
  const visible = teams.filter(team => [team.name,team.code].some(value => value?.toLowerCase().includes(query)));
  return <div className={s.teamPicker} role="group" aria-label={label}>
    <div className={s.teamPickerTools}><strong>{label}</strong><span>{active.size} selected</span></div>
    {teams.length > 8 && <input type="search" aria-label={`Search ${label.toLowerCase()}`} placeholder="Find a team" value={search}
      onChange={input => setSearch(input.target.value)}/>}
    {visible.length > 0 ? <div className={s.teamChecks}>{visible.map(team => {
      const pressed = active.has(team.id);
      return <button key={team.id} type="button" aria-pressed={pressed} onClick={() => onChange(pressed
        ? selected.filter(id => id !== team.id) : [...selected,team.id])}>
        <span className={s.teamCheckMark} aria-hidden="true">{pressed && <CheckIcon size={13} weight="bold"/>}</span>{team.name}
      </button>;
    })}</div> : <p>{teams.length ? "No teams match the search." : "No teams are registered."}</p>}
  </div>;
}

export function StudioCompetitionStage({ event, stage, container, onClose, onApply, gamePresets }: DialogProps & {
  stage?: CompetitionStage; onApply: (stage: CompetitionStage) => void; gamePresets?: boolean;
}) {
  const [name, setName] = useState(stage?.name ?? "");
  const formats = event.game === "bgmi" || event.game === "pubgm" || event.game === "pubg"
    ? [...stageFormats[event.format], "Squad TPP", "Squad FPP", "Duo TPP", "Duo FPP", "Solo TPP", "Solo FPP"]
    : stageFormats[event.format];
  const [format, setFormat] = useState(stage?.format && !formats.includes(stage.format) ? "custom" : stage?.format ?? "");
  const [customFormat, setCustomFormat] = useState(stage?.format ?? "");
  const displayFormat = format === "custom" ? customFormat.trim() : format;
  const [rules, setRules] = useState(stage?.rules.join("\n") ?? "");
  const [groups, setGroups] = useState(stage?.groups ?? []);
  const [scoring, setScoring] = useState(!!stage?.scoring);
  const [placement, setPlacement] = useState(stage?.scoring?.placementPoints.join(", ") ?? "");
  const [eliminations, setEliminations] = useState(stage?.scoring?.eliminationPoints.toString() ?? "");
  const [order, setOrder] = useState<Tie[]>(stage?.scoring?.tieBreakers ?? defaultTieOrder);
  const [groupScoring, setGroupScoring] = useState(Boolean(stage?.scoring?.byGroup));
  const [advancement, setAdvancement] = useState(stage?.advancement ?? []);
  const [eliminated, setEliminated] = useState(stage?.eliminatedTeamIds ?? []);
  const [eliminatedBadgeColor,setEliminatedBadgeColor] = useState(stage?.eliminatedBadgeColor);
  const [outcomesOn, setOutcomesOn] = useState(stage?.outcomesOn ?? "");
  const advancing = new Set(advancement.flatMap(route => route.teamIds));
  const [error, setError] = useState("");
  const presets = event.stages.filter(row => row.id !== stage?.id && row.scoring);
  const otherStages = event.stages.filter(row => row.id !== stage?.id);
  function editRoute(index: number, changes: Partial<NonNullable<CompetitionStage["advancement"]>[number]>) {
    setAdvancement(rows => rows.map((row, current) => current === index ? { ...row, ...changes } : row));
  }
  const scoreRules = {
    placementPoints: placement.split(",").map(value => /^\d+$/.test(value.trim()) ? Number(value.trim()) : NaN),
    eliminationPoints: /^\d+$/.test(eliminations) ? Number(eliminations) : NaN,
    tieBreakers: order,
  };

  function apply() {
    const configuration = scoring ? { ...scoreRules,
      ...(groupScoring ? { byGroup: true as const } : {}),
    } : undefined;
    const largestLobby = Math.max(0, ...event.brMatches.filter(match => match.stageId === stage?.id).map(match => match.results.length));
    if (configuration && (!validCompetitionScoring(configuration) || configuration.placementPoints.length < largestLobby)) {
      setError("Enter whole points for eliminations and every placement in the largest lobby.");
      return;
    }
    const names = groups.map(group => group.name.trim());
    if (names.some(value => !value) || new Set(names.map(value => value.toLowerCase())).size !== names.length) {
      setError("Give each group a distinct name.");
      return;
    }
    if (configuration?.byGroup && (!groups.length ||
        event.brMatches.some(match => match.stageId === stage?.id && !competitionScoringGroup(groups, match.results.map(row => row.teamId))) ||
        event.fixtures?.some(fixture => fixture.stageId === stage?.id && fixture.match && !fixture.cancelled && !competitionScoringGroup(groups, fixture.match.teamIds)))) {
      setError("Assign each match lobby to one group before calculating group standings.");
      return;
    }
    if (advancement.some(row => !otherStages.some(target => target.id === row.targetStageId) ||
        !row.label.trim() || !Number.isInteger(row.places) || row.places < 1 || row.places > 100)) {
      setError("Set a destination, qualification rule and number of places for each route.");
      return;
    }
    if (eliminated.some(id => advancing.has(id))) {
      setError("Remove teams from their qualification route before marking them eliminated.");
      return;
    }
    if (outcomesOn && !validIsoDay(outcomesOn)) {
      setError("Enter a valid outcome announcement date.");
      return;
    }
    onApply({ ...stage, id: stage?.id ?? crypto.randomUUID(), name: name.trim(), format: displayFormat,
      rules: rules.split("\n").map(line => line.trim()).filter(Boolean), groups: groups.map((group, index) => ({ ...group, name: names[index] })), scoring: configuration,
      eliminatedTeamIds:eliminated.length ? eliminated : undefined, eliminatedBadgeColor, outcomesOn:outcomesOn || undefined,
      advancement: advancement.length ? advancement.map(row => ({ ...row, label: row.label.trim() })) : undefined });
  }

  return <StudioDialog title={stage ? "Edit stage" : "Add stage"} container={container} onClose={onClose}
    onApply={apply} applyLabel="Apply to draft" disabled={!name.trim() || !displayFormat}>
    <StudioEditorFields>
      <StudioEditorField label="Stage name"><input value={name} maxLength={180} onChange={input => setName(input.target.value)}/></StudioEditorField>
      <EsportsSelect label="Stage format" value={format} onValueChange={setFormat} options={[
        ...formats.map(value => ({ value, label: value })), { value: "custom", label: "Custom format" },
      ]}/>
      {format === "custom" && <StudioEditorField label="Custom format" wide><input value={customFormat} maxLength={180} onChange={input => setCustomFormat(input.target.value)}/></StudioEditorField>}
      <StudioEditorField label="Stage rules" hint="Enter one rule per line." wide><textarea value={rules} maxLength={6000} rows={3} onChange={input => setRules(input.target.value)}/></StudioEditorField>
    </StudioEditorFields>
    {event.format === "battle-royale" && <StudioEditorCard title="Scoring" actions={
      <StudioEditorToggle label="Calculate standings from scorecards" checked={scoring} onChange={setScoring}/>
    }>
      {scoring ? <StudioEditorFields>
        {gamePresets && <StudioScoringPresets eventId={event.id} scoring={scoreRules} onApply={preset => {
          setPlacement(preset.placementPoints.join(", "));
          setEliminations(String(preset.eliminationPoints));
          setOrder(preset.tieBreakers);
        }}/>}
        {presets.length > 0 && <EsportsSelect label="Copy scoring from stage" value="" placeholder="Choose a configured stage"
          options={presets.map(row => ({ value: row.id, label: row.name }))} wide onValueChange={id => {
            const preset = presets.find(row => row.id === id)?.scoring;
            if (!preset) return;
            setPlacement(preset.placementPoints.join(", ")); setEliminations(String(preset.eliminationPoints)); setOrder(preset.tieBreakers);
          }}/>}
        <EsportsSelect label="Standings scope" value={groupScoring ? "groups" : "stage"}
          options={[{value:"stage",label:"Whole stage"},{value:"groups",label:"Separate groups"}]}
          onValueChange={value => setGroupScoring(value === "groups")}/>
        <StudioEditorField label="Points per elimination"><input type="number" min={0} max={100} value={eliminations} onChange={input => setEliminations(input.target.value)}/></StudioEditorField>
        <StudioEditorField label="Placement points" hint="Enter the points for first place onward, separated by commas."><input value={placement} onChange={input => setPlacement(input.target.value)}/></StudioEditorField>
        {order.map((value, index) => <EsportsSelect key={index} label={`Tiebreak ${index + 1}`} value={value}
          options={availableTieBreakers.map(key => ({ value: key, label: tieLabels[key] }))} onValueChange={selected => {
            const key = selected as Tie;
            setOrder(items => items.map((item, i) => i === index ? key : item === key ? value : item));
          }}/>)}
        {availableTieBreakers.some(key => !order.includes(key)) && <StudioEditorButton onClick={() => {
          const rule = availableTieBreakers.find(key => !order.includes(key));
          if (rule) setOrder([...order, rule]);
        }}>Add tiebreak</StudioEditorButton>}
      </StudioEditorFields> : <p>Existing source standings can be viewed in Points table. Turn on scoring to calculate standings from scorecards.</p>}
    </StudioEditorCard>}
    <fieldset>
      <legend>Groups</legend>
      {groups.map((group, index) => <div key={index} className={s.groupFields}>
        <StudioEditorFields>
          <StudioEditorField label={`Group ${index + 1} name`}><input value={group.name} maxLength={120}
            onChange={input => setGroups(rows => rows.map((item, i) => i === index ? { ...item, name: input.target.value } : item))}/></StudioEditorField>
        </StudioEditorFields>
        <StageTeamPicker teams={event.teams} selected={group.teamIds} label={`Group ${index + 1} teams`} onChange={teamIds =>
          setGroups(rows => rows.map((item,i) => i === index ? { ...item,teamIds } : item))}/>
        <StudioEditorButton emphasis="danger" onClick={() => setGroups(rows => rows.filter((_, i) => i !== index))}>Remove group</StudioEditorButton>
      </div>)}
      <StudioEditorButton disabled={groups.length >= 64} onClick={() => setGroups(rows => [...rows, { name: "", teamIds: [] }])}>Add group</StudioEditorButton>
    </fieldset>
    {otherStages.length > 0 && <StudioEditorCard title="Qualification routes">
      {advancement.map((row, index) => {
        const destination = otherStages.find(stage => stage.id === row.targetStageId)?.name ?? "Advance";
        const tone = standingRouteBadge(row.standingsBadge,destination);
        return <fieldset className={s.groupFields} key={index}>
        <legend>Route {index + 1}</legend>
        <StudioEditorFields>
          <EsportsSelect label="Destination stage" value={row.targetStageId} options={otherStages.map(stage => ({value:stage.id,label:stage.name}))}
            onValueChange={targetStageId => editRoute(index, {targetStageId})}/>
          <StudioEditorField label="Places"><input type="number" min={1} max={100} value={row.places || ""} onChange={e => editRoute(index,{places:Number(e.target.value)})}/></StudioEditorField>
          <EsportsSelect label="Qualification scope" value={row.scope ?? ""} onValueChange={value => editRoute(index,{scope:(value || undefined) as typeof row.scope})}
            options={[{value:"",label:"Unspecified"},{value:"stage",label:"Whole stage"},{value:"group",label:"Per group"},{value:"day",label:"Per match day"}]}/>
          <EsportsSelect label="Points after advancing" value={row.points ?? ""} onValueChange={value => editRoute(index,{points:(value || undefined) as typeof row.points})}
            options={[{value:"",label:"Unspecified"},{value:"carry",label:"Carry over"},{value:"reset",label:"Reset"}]}/>
          {event.format === "battle-royale" && <EsportsSelect label="Points Table badge" value={tone}
            options={[{value:"advance",label:"Advance"},{value:"second-chance",label:"Second chance"},{value:"hidden",label:"Hide badge"}]}
            onValueChange={value => editRoute(index,{standingsBadge:value as typeof tone})}/>}
          <StudioEditorField label="Qualification rule" wide><input value={row.label} maxLength={180} placeholder="Top teams advance" onChange={e => editRoute(index,{label:e.target.value})}/></StudioEditorField>
        </StudioEditorFields>
        {event.format === "battle-royale" && tone !== "hidden" && <StudioOutcomeColor label="Route badge color" outcome={{
          label:destination,tone,color:row.standingsBadgeColor,
        }} onChange={color => editRoute(index,{standingsBadgeColor:color})}/>}
        <StudioEditorToggle label="Top-ranked teams advance" checked={Boolean(row.topRanked)} onChange={checked => editRoute(index, {topRanked:checked || undefined})}/>
        {row.points === "carry" && <p>Carry-over is shown on the public route. Enter official starting points with the destination stage’s published results.</p>}
        <StageTeamPicker teams={event.teams} selected={row.teamIds} label={`Confirmed qualifiers for route ${index+1}`}
          onChange={teamIds => editRoute(index,{teamIds})}/>
        <StudioEditorButton emphasis="danger" onClick={() => setAdvancement(rows => rows.filter((_, i) => i !== index))}>Remove route</StudioEditorButton>
        </fieldset>;
      })}
      <StudioEditorButton disabled={advancement.length >= 40} onClick={() => setAdvancement(rows =>
        [...rows,{targetStageId:otherStages[0].id,label:"",places:1,teamIds:[]}])}>Add route</StudioEditorButton>
    </StudioEditorCard>}
    {event.format === "battle-royale" && <StudioEditorCard title="Points Table outcomes">
      <div className={s.outcomeDate}><StudioDateField label="Outcome announcement date" value={outcomesOn} onChange={setOutcomesOn}/></div>
      <p>Day views show outcomes from this date onward. Leave the date blank to show badges on the stage total only.</p>
      <StudioOutcomeColor label="Eliminated badge color" outcome={{label:"Eliminated",tone:"eliminated",color:eliminatedBadgeColor}}
        onChange={setEliminatedBadgeColor}/>
      <StageTeamPicker teams={event.teams.filter(team => !advancing.has(team.id) || eliminated.includes(team.id))}
        selected={eliminated} label="Eliminated teams" onChange={setEliminated}/>
    </StudioEditorCard>}
    {error && <StudioEditorNotice error>{error}</StudioEditorNotice>}
  </StudioDialog>;
}

export function StudioCompetitionMatch({ event, stage, existing, container, onClose, onApply }: DialogProps & {
  stage: CompetitionStage; existing?: CompetitionFixture | CompetitionSeries; onApply: (entry: CompetitionFixture | CompetitionSeries) => void;
}) {
  const br = event.format === "battle-royale";
  const fixture = existing && "label" in existing ? existing : undefined;
  const series = existing && "score" in existing ? existing : undefined;
  const fixtures = (event.fixtures ?? []).filter(row => row.stageId === stage.id && row.id !== existing?.id);
  const present = new Set([
    ...fixtures.flatMap(fixture => fixture.match ? [fixture.match.number] : []),
    ...event.brMatches.filter(match => match.stageId === stage.id).flatMap(match => match.number !== undefined ? [match.number] : []),
  ]);
  const [number, setNumber] = useState(String(fixture?.match?.number ?? Math.max(0, ...present) + 1));
  const [map, setMap] = useState(fixture?.match?.map ?? "");
  const [time, setTime] = useState(esportsDateTimeInput(existing?.startsAt));
  const entrants = stage.groups?.flatMap(group => group.teamIds) ?? [];
  const entered = new Set([...entrants, ...(fixture?.match?.teamIds ?? []), ...(series?.teamIds ?? [])]);
  const teams = event.teams.filter(team => !entrants.length || entered.has(team.id));
  const [lobby, setLobby] = useState<string[]>(fixture?.match?.teamIds ?? []);
  const [teamA, setTeamA] = useState(series?.teamIds[0] ?? "");
  const [teamB, setTeamB] = useState(series?.teamIds[1] ?? "");
  const [bestOf, setBestOf] = useState(series?.bestOf?.toString() ?? "");
  const [allowDraw, setAllowDraw] = useState(series?.allowDraw === true);
  const [veto, setVeto] = useState(series?.veto?.join("\n") ?? "");
  const [advantageTeam, setAdvantageTeam] = useState(series?.mapAdvantage?.[0] ? "a" : series?.mapAdvantage?.[1] ? "b" : "");
  const [advantageMaps, setAdvantageMaps] = useState(String(series?.mapAdvantage?.find(Boolean) ?? 1));
  const [sourceUrl, setSource] = useState(existing?.sourceUrl ?? event.sources.find(source => !source.retired)?.url ?? "");
  const [error, setError] = useState("");
  const settled = series?.status === "live" || series?.status === "completed";
  const hasResults = settled || Boolean(series?.maps.length || series?.score.some(score => score !== null));
  const evenFormat = Number(bestOf) >= 2 && Number(bestOf) % 2 === 0;
  const maximumAdvantage = Math.floor(Number(bestOf) / 2);

  function apply() {
    const id = existing?.id ?? crypto.randomUUID();
    const startsAt = time === esportsDateTimeInput(existing?.startsAt) ? existing?.startsAt ?? null
      : time ? new Date(time + "+05:30").toISOString() : null;
    if (br) {
      const value = Number(number);
      if (!Number.isInteger(value) || value < 1 || value > 1000 || present.has(value) || (stage.scoring && stage.scoring.placementPoints.length < lobby.length)) {
        setError("Choose an unused match number and provide scoring for all lobby placements.");
        return;
      }
      if (stage.scoring?.byGroup && !competitionScoringGroup(stage.groups,lobby)) {
        setError("Choose teams from one assigned group.");
        return;
      }
      onApply({ ...fixture, id, stageId: stage.id, startsAt, label: `Match ${value} · ${map.trim()}`, sourceUrl, match: { number: value, map: map.trim(), teamIds: lobby } });
      return;
    }
    const count = bestOf === "" ? null : Number(bestOf);
    if (teamA && teamA === teamB) {
      setError("Choose different teams for the two slots.");
      return;
    }
    if (count !== null && (!Number.isInteger(count) || count < 1 || count > 9)) {
      setError("Enter a whole number from 1 to 9, or leave Best of blank until confirmed.");
      return;
    }
    if (settled && (!teamA || !teamB || count === null)) {
      setError("A live or completed series needs both teams and a confirmed Best of.");
      return;
    }
    const amount = Number(advantageMaps);
    if (advantageTeam && (!Number.isInteger(amount) || amount < 1 || amount > maximumAdvantage)) {
      setError("Enter a starting advantage that fits Best of.");
      return;
    }
    const vetoLines = veto.split("\n").map(line => line.trim()).filter(Boolean);
    if (vetoLines.length > 20 || vetoLines.some(line => line.length > 180)) { setError("Use at most 20 pick or ban entries, up to 180 characters each."); return; }
    const next: CompetitionSeries = { status: "scheduled", score: [null, null], nextSeriesId: null, maps: [], ...series,
      id, stageId: stage.id, startsAt, sourceUrl, teamIds: [teamA || null, teamB || null], bestOf: count,
      veto: vetoLines.length ? vetoLines : undefined,
      allowDraw: allowDraw || undefined, mapAdvantage: advantageTeam ? [advantageTeam === "a" ? amount : 0, advantageTeam === "b" ? amount : 0] : undefined };
    if (next.maps.some(map => map.agentPicks?.some(pick => !next.teamIds.includes(pick.teamId)) ||
      map.roundWinners?.some(winner => !next.teamIds.includes(winner)))) {
      setError("Clear the previous team's agent picks or round wins before changing its slot.");
      return;
    }
    const issue = competitionSeriesScoreIssues(next)[0];
    if (issue) { setError(issue); return; }
    onApply(next);
  }

  return <StudioDialog title={settled ? "Edit series format" : existing ? "Edit schedule" : br ? "Add match" : "Add series"} container={container} onClose={onClose} onApply={apply}
    applyLabel={settled ? "Apply format" : existing ? "Apply schedule" : "Add to draft"} disabled={!sourceUrl || (br && (!map.trim() || lobby.length < 2))}>
    <StudioEditorFields>
      {br ? <>
        <StudioEditorField label="Match number"><input type="number" min={1} max={1000} value={number} onChange={input => setNumber(input.target.value)}/></StudioEditorField>
        <StudioEditorField label="Map"><input value={map} maxLength={80} onChange={input => setMap(input.target.value)}/></StudioEditorField>
      </> : <StudioEditorField label="Best of" hint="Leave blank until the format is confirmed."><input type="number" min={1} max={9} value={bestOf} onChange={input => {
        const value = input.target.value;
        setBestOf(value);
        setError("");
        if (Number(value) < 2 || Number(value) % 2 !== 0) setAllowDraw(false);
        if (Number(value) < 2) setAdvantageTeam("");
      }}/></StudioEditorField>}
      {!settled && <><StudioEditorField label="Scheduled start (IST)"><input type="datetime-local" value={time} onChange={input => setTime(input.target.value)}/></StudioEditorField>
        <EsportsSelect label="Source" value={sourceUrl} onValueChange={setSource} options={competitionSourceOptions(event.sources, sourceUrl)}/></>}
      {!br && ([[teamA, setTeamA, "Team A"], [teamB, setTeamB, "Team B"]] as const).map(([value, set, label], index) =>
        <EsportsSelect key={label} label={label} value={value} onValueChange={set} placeholder="To be confirmed"
          disabled={hasResults && !!series?.teamIds[index]}
          options={[{ value: "", label: "To be confirmed" }, ...teams.map(team => ({ value: team.id, label: team.name }))]}/>
      )}
    </StudioEditorFields>
    {hasResults && <p>Confirmed teams are locked because this series has recorded results.</p>}
    {!br && <StudioEditorCard title="Series rules">
      <StudioEditorField label="Published picks and bans" hint="Enter one pick or ban per line in official order." wide>
        <textarea value={veto} rows={4} maxLength={3600} onChange={e => setVeto(e.target.value)}/>
      </StudioEditorField>
      {evenFormat && <StudioEditorToggle label="Allow a drawn series" checked={allowDraw} onChange={setAllowDraw}/>}
      <StudioEditorFields>
        <EsportsSelect label="Starting map advantage" value={advantageTeam} onValueChange={value => { setAdvantageTeam(value); setError(""); }} disabled={maximumAdvantage < 1}
          options={[{ value:"", label:"No advantage" }, { value:"a", label:"Team A" }, { value:"b", label:"Team B" }]}/>
        {advantageTeam && <StudioEditorField label="Starting map wins"><input type="number" min={1} max={maximumAdvantage}
          value={advantageMaps} onChange={input => { setAdvantageMaps(input.target.value); setError(""); }}/></StudioEditorField>}
      </StudioEditorFields>
    </StudioEditorCard>}
    {br && <fieldset><legend>Match teams</legend>
      {stage.groups?.length ? <EsportsSelect label="Load group" value="" placeholder="Choose a group"
        options={stage.groups.map((group, index) => ({ value: String(index), label: group.name }))}
        onValueChange={value => setLobby(stage.groups![Number(value)].teamIds)}/> : null}
      <StageTeamPicker teams={teams} selected={lobby} label="Match lineup" onChange={setLobby}/>
    </fieldset>}
    {error && <StudioEditorNotice error>{error}</StudioEditorNotice>}
  </StudioDialog>;
}

export function StudioSeriesResult({ event, series, container, onClose, onApply }: DialogProps & {
  series: CompetitionSeries; onApply: (series: CompetitionSeries) => void;
}) {
  const [status, setStatus] = useState(series.status);
  const [score, setScore] = useState(series.score.map(value => value?.toString() ?? ""));
  const [maps, setMaps] = useState(series.maps);
  const [roundEntries, setRoundEntries] = useState(() => Object.fromEntries(series.maps.map(map => [map.id,
    (map.roundWinners ?? []).map(id => id === series.teamIds[0] ? "A" : "B").join(" "),
  ])));
  const [destinations, setDestinations] = useState(series.destinations ?? []);
  const [error, setError] = useState("");
  const names = new Map(event.teams.map(team => [team.id, team.name]));
  const label = (item: CompetitionSeries) => item.teamIds.map(id => names.get(id ?? "") ?? "Awaiting team").join(" vs ");
  const other = event.series.filter(item => item.id !== series.id);
  const maximum = series.bestOf ? Math.floor(series.bestOf / 2) + 1 : 9;
  const maxMaps = series.bestOf === null ? 9 : series.bestOf - (series.mapAdvantage ?? [0,0]).reduce((sum, value) => sum + value, 0);
  function apply() {
    if ((status === "live" || status === "completed") && (series.bestOf === null || series.teamIds.some(id => id === null))) {
      setError("Confirm both teams and Best of in Edit schedule before recording a live or completed series.");
      return;
    }
    const values = score.map(value => value === "" ? null : Number(value)) as CompetitionSeries["score"];
    const roundTokens = new Map(maps.map(map => [map.id, (roundEntries[map.id] ?? "").toUpperCase().split(/[\s,]+/).filter(Boolean)]));
    for (const [id, tokens] of roundTokens) {
      const map = maps.find(row => row.id === id)!;
      if (tokens.length > 100 || tokens.some(token => token !== "A" && token !== "B") || tokens.length && series.teamIds.some(team => !team) ||
        ["A","B"].some((token,index) => map.score[index] != null && tokens.filter(value => value === token).length > map.score[index]!)) {
        setError("Enter confirmed round winners as A or B in order. The round counts must fit the map score.");
        return;
      }
    }
    const submittedMaps = maps.map(map => {
      const [left,right] = map.score;
      const completed = (map.status ?? (map.winnerId ? "completed" : "scheduled")) === "completed";
      const winnerId = completed && left !== null && right !== null && left !== right
        ? series.teamIds[left > right ? 0 : 1] : null;
      const picks = map.agentPicks?.map(pick => ({...pick,agent:pick.agent.trim()})).filter(pick => pick.agent);
      const rounds = roundTokens.get(map.id)!.map(token => series.teamIds[token === "A" ? 0 : 1]!);
      return { ...map, name: map.name.trim(), winnerId, agentPicks:picks?.length ? picks : undefined,
        roundWinners:rounds.length ? rounds : undefined };
    });
    if (submittedMaps.some(map => !map.name || (event.format === "codm" && !map.mode) || (map.status === "completed" && !map.winnerId))) {
      setError("Enter each map name and game mode where required, with a winner for completed maps.");
      return;
    }
    if (submittedMaps.some(map => (map.agentPicks?.length ?? 0) > 10)) {
      setError("A VALORANT map can have up to ten agent picks.");
      return;
    }
    const next = { ...series, status, score: values, maps: submittedMaps, destinations };
    const issue = competitionSeriesScoreIssues(next)[0];
    if (issue) { setError(issue); return; }
    onApply(next);
  }
  function editMap(id: string, update: Partial<CompetitionSeries["maps"][number]>) {
    setMaps(items => items.map(map => map.id === id ? { ...map, ...update } : map));
  }
  const agentRosters = event.game === "valorant" ? event.teams.filter(team => series.teamIds.includes(team.id)) : [];
  const statuses = event.status === "upcoming" ? ["scheduled"] : ["scheduled", "live", "completed", "reported"];
  return <StudioDialog title={label(series)} container={container} onClose={onClose}
    applyLabel="Apply to draft" onApply={apply}>
    <StudioEditorFields>
      <EsportsSelect label="Series status" wide value={status} onValueChange={value => setStatus(value as CompetitionSeries["status"])}
        options={statuses.map(value => ({ value, label: value[0].toUpperCase() + value.slice(1) }))}/>
      {series.teamIds.map((id, index) => <StudioEditorField label={`${names.get(id ?? "") ?? `Team ${index + 1}`} score`} key={index}>
        <input value={score[index]} min={0} max={maximum} type="number" onChange={input =>
          setScore(rows => rows.map((value, i) => i === index ? input.target.value : value))}/>
      </StudioEditorField>)}
      {other.length > 0 && (["win", "loss"] as const).map(outcome => {
        const edge = destinations.find(item => item.outcome === outcome);
        const applyEdge = (part: { seriesId: string; slot: 0 | 1 }) => setDestinations(rows => [
          ...rows.filter(item => item.outcome !== outcome), ...(part.seriesId ? [{ outcome, ...part }] : []),
        ]);
        const team = outcome === "win" ? "Winner" : "Loser";
        return <div key={outcome} className={s.groupFields}>
          <EsportsSelect label={`${team} advances to`} value={edge?.seriesId ?? ""} onValueChange={value => applyEdge({ seriesId: value, slot: edge?.slot ?? 0 })}
            options={[{ value: "", label: "No destination" }, ...other.map(item => ({ value: item.id, label: label(item) }))]}/>
          {edge && <EsportsSelect label={`${team} slot`} value={String(edge.slot)} onValueChange={value => applyEdge({ seriesId: edge.seriesId, slot: value === "1" ? 1 : 0 })}
            options={[{ value: "0", label: "Team A" }, { value: "1", label: "Team B" }]}/>}
        </div>;
      })}
    </StudioEditorFields>
    <fieldset>
      <legend>Maps</legend>
      {maps.map((map,index) => <div key={map.id} className={s.groupFields}>
        <StudioEditorFields>
          <StudioEditorField label={`Map ${index + 1} name`}><input value={map.name} maxLength={300} onChange={input => editMap(map.id,{name:input.target.value})}/></StudioEditorField>
          {event.format === "codm" && <EsportsSelect label={`Map ${index + 1} mode`} value={map.mode ?? ""} onValueChange={mode => editMap(map.id, { mode: mode || null })}
            options={[{ value: "", label: "Choose mode" }, ...["Hardpoint", "Search and Destroy", "Control"].map(mode => ({ value: mode, label: mode }))]}/>}
          <EsportsSelect label={`Map ${index + 1} status`} value={map.status ?? (map.winnerId ? "completed" : "scheduled")} onValueChange={value =>
            editMap(map.id, { status: value as NonNullable<typeof map.status> })}
            options={[{ value: "scheduled", label: "Scheduled" }, { value: "live", label: "Live" }, { value: "completed", label: "Completed" }]}/>
          {series.teamIds.map((id, slot) => <StudioEditorField key={slot} label={`Map ${index + 1} ${names.get(id ?? "") ?? `Team ${slot + 1}`} score`}>
            <input type="number" min={0} value={map.score[slot] ?? ""} onChange={input => {
              const score = [...map.score] as typeof map.score;
              score[slot] = input.target.value ? Number(input.target.value) : null;
              editMap(map.id,{score});
            }}/>
          </StudioEditorField>)}
        </StudioEditorFields>
        {event.format === "tactical" && series.teamIds.every(Boolean) && <StudioEditorField label={`Map ${index + 1} round winners`}
          hint={`In match order, use A for ${names.get(series.teamIds[0]!)} and B for ${names.get(series.teamIds[1]!)}. Leave blank when unconfirmed.`}>
          <input maxLength={300} value={roundEntries[map.id] ?? ""} onChange={input => setRoundEntries(old => ({...old,[map.id]:input.target.value}))}/>
        </StudioEditorField>}
        {agentRosters.some(team => team.roster.some(player => !player.isStaff)) && <details className={s.groupFields}>
          <summary>Map {index + 1} agent picks</summary>
          {agentRosters.map(team => <fieldset key={team.id}>
            <legend>{team.name}</legend>
            <StudioEditorFields>{team.roster.filter(player => !player.isStaff).map(player => <StudioEditorField key={player.id} label={`${player.name} agent`}>
              <input maxLength={50} value={map.agentPicks?.find(pick => pick.teamId === team.id && pick.playerId === player.id)?.agent ?? ""}
                onChange={input => {
                  const other = (map.agentPicks ?? []).filter(pick => pick.teamId !== team.id || pick.playerId !== player.id);
                  const agent = input.target.value;
                  editMap(map.id,{agentPicks:agent ? [...other,{teamId:team.id,playerId:player.id,agent}] : other});
                }}/>
            </StudioEditorField>)}</StudioEditorFields>
          </fieldset>)}
        </details>}
        <StudioEditorButton emphasis="danger" onClick={() => setMaps(items => items.filter(item => item.id !== map.id))}>Remove map</StudioEditorButton>
      </div>)}
      <StudioEditorButton disabled={maps.length >= maxMaps} onClick={() => setMaps(items => [...items,{
        id:crypto.randomUUID(),name:"",mode:null,score:[null,null],winnerId:null,status:"scheduled",sourceUrl:series.sourceUrl,
      }])}>Add map</StudioEditorButton>
    </fieldset>
    {error && <StudioEditorNotice error>{error}</StudioEditorNotice>}
  </StudioDialog>;
}
