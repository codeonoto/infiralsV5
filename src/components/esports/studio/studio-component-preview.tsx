"use client";

import { EyeIcon, FloppyDiskIcon, PencilSimpleIcon, TrashIcon } from "@phosphor-icons/react";
import { useState } from "react";
import type { Competition, CompetitionStage } from "@/lib/esports/competition";
import type { GameId } from "@/lib/esports/types";
import { EsportsSelect } from "../esports-select";
import { StudioEventCommand, StudioEventNavigation, type StudioEventSection } from "./studio-event-chrome";
import { StudioEditorButton, StudioEditorCard, StudioEditorField, StudioEditorFields, StudioEditorNotice, StudioEditorSection, StudioEditorToggle, StudioFilePicker } from "./studio-editor-ui";
import { StudioMatchCard } from "./studio-match-cards";
import { StudioDialog } from "./studio-dialog";
import { StudioCompetitionStage } from "./studio-competition-setup";
import { StudioStageStandingsSettings } from "./studio-outcome-colors";
import { StudioQualificationSetup } from "./studio-qualification-setup";
import { EsportsCountryPicker } from "../esports-country-picker";
import nav from "./studio-navigation-control.module.css";
import styles from "./studio-editor-ui.module.css";

export type StudioMatchExample = { number?: number; map: string; teamCount: number; date?: string | null; winner?: string; logo?: string; points?: number | null; elims?: number };

export function StudioComponentPreview({ game, eventName, eventStatus, match, competition }: {
  game?: GameId; eventName?: string; eventStatus?: string; match?: StudioMatchExample; competition?: Competition;
}) {
  const [name, setName] = useState(eventName ?? "");
  const [status, setStatus] = useState(eventStatus?.toLowerCase() ?? "upcoming");
  const [section, setSection] = useState<StudioEventSection>("event");
  const [saved, setSaved] = useState(false);
  const [preview, setPreview] = useState(false);
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const [titleDraft, setTitleDraft] = useState<string | null>(null);
  const [scoring, setScoring] = useState(true);
  const [fileName, setFileName] = useState("");
  const [showStage, setShowStage] = useState(false);
  const [showProgression, setShowProgression] = useState(false);
  const [finalStage,setFinalStage] = useState(competition?.progressionFinalStageId);
  const [showOutcomeColors,setShowOutcomeColors] = useState(false);
  const [country,setCountry] = useState<string>();
  const stageExample = competition?.stages.find(stage => stage.advancement?.length) ?? competition?.stages[0];
  const [stageDraft, setStageDraft] = useState<CompetitionStage | undefined>(stageExample);
  function reset() {
    setName(eventName ?? "");
    setStatus(eventStatus?.toLowerCase() ?? "upcoming");
    setSaved(false);
    setPreview(false);
    setSection("event");
    setScoring(true);
    setFileName("");
    setStageDraft(stageExample);
    setFinalStage(competition?.progressionFinalStageId);
    setCountry(undefined);
  }
  return <div ref={setContainer} className={styles.sampleStudio}>
    <StudioEventCommand game={game} name={name || "Event details"} status={saved ? "Draft saved" : "Component preview"}
      onBack={reset} actions={<>
        <button type="button" className={nav.control} disabled={!name.trim()} onClick={() => setSaved(true)}><FloppyDiskIcon size={16} aria-hidden="true"/>Save draft</button>
        <button type="button" className={nav.control} aria-pressed={preview} onClick={() => setPreview(value => !value)}><EyeIcon size={16} aria-hidden="true"/>Preview</button>
        <button type="button" className={nav.control} data-emphasis="primary" disabled>Publish</button>
      </>}/>
    <StudioEventNavigation section={section} sectionIds={["matches", "event", "teams"]} onChange={setSection}/>
    <StudioEditorSection id="sample-studio-heading" title={section === "event" ? "Event details" : section === "teams" ? "Teams & rosters" : "Matches"}
      actions={<StudioEditorButton onClick={reset}>Reset preview</StudioEditorButton>}>
      {section === "event" ? <StudioEditorCard title="Event identity" actions={<StudioEditorButton emphasis="primary" onClick={() => setTitleDraft(name)}>
        <PencilSimpleIcon size={16} aria-hidden="true"/>Edit event name
      </StudioEditorButton>}>
        <StudioEditorFields>
          <StudioEditorField label="Event name"><input value={name} onChange={event => { setName(event.target.value); setSaved(false); }}/></StudioEditorField>
          <EsportsSelect label="Event status" value={status} options={[{ value: "upcoming", label: "Upcoming" }, { value: "ongoing", label: "Ongoing" }, { value: "completed", label: "Completed" }]} onValueChange={value => { setStatus(value); setSaved(false); }}/>
        </StudioEditorFields>
      </StudioEditorCard> : section === "teams" ? <StudioEditorCard title="Team identity">
        <StudioEditorFields><EsportsCountryPicker value={country} onChange={setCountry}/></StudioEditorFields>
      </StudioEditorCard> : match ? <div className={styles.sampleMatch}>
        <StudioMatchCard label={match.map} title={match.map} number={match.number} state="Result recorded" date={match.date} points={match.points}
          winner={match.winner ? { name: match.winner, logo: match.logo } : undefined} facts={[{ label: "Teams", value: match.teamCount }]}
          scores={match.winner ? [{label:"Elims",value:match.elims}] : undefined}
          actions={<><StudioEditorButton disabled>Edit scorecard</StudioEditorButton><StudioEditorButton iconOnly emphasis="danger" aria-label="Delete match" disabled><TrashIcon size={16} aria-hidden="true"/></StudioEditorButton></>} completed/>
      </div> : <StudioEditorCard><p>No published scorecard is available for this preview.</p></StudioEditorCard>}
      {section === "matches" && <>
        {competition && stageDraft && <StudioEditorCard title="Stage qualification" actions={<>
          {competition.stages.length > 1 && <StudioEditorButton onClick={() => setShowProgression(true)}>Road to Final</StudioEditorButton>}
          {competition.format === "battle-royale" && <StudioEditorButton onClick={() => setShowOutcomeColors(true)}>Table outcomes</StudioEditorButton>}
          <StudioEditorButton onClick={() => setShowStage(true)}>Edit stage rules</StudioEditorButton>
        </>}><p>{stageDraft.name} · {stageDraft.advancement?.length ?? 0} qualification routes</p></StudioEditorCard>}
        <StudioEditorCard title="Scoring" actions={<StudioEditorToggle label="Calculate standings from scorecards" checked={scoring} onChange={setScoring}/>}>
          <p>Use stage scoring to calculate the Points table from scorecards.</p>
        </StudioEditorCard>
        <StudioEditorCard title="Scorecard CSV" actions={<StudioFilePicker label="Choose CSV" accept=".csv,text/csv" onFile={file => setFileName(file.name)}/>}>
          {fileName && <p role="status">{fileName}</p>}
        </StudioEditorCard>
      </>}
      {preview && <StudioEditorCard title={name || "Event details"}><p>Event status: {status}</p></StudioEditorCard>}
      {saved && <StudioEditorNotice>Draft saved in this preview.</StudioEditorNotice>}
    </StudioEditorSection>
    {showProgression && competition && <StudioDialog title="Road to Final" wide container={container} onClose={() => setShowProgression(false)}>
      <StudioQualificationSetup event={{...competition,progressionFinalStageId:finalStage,
        stages:competition.stages.map(stage => stage.id === stageDraft?.id ? stageDraft : stage)}}
        change={(_,id) => setFinalStage(id)} onEdit={stage => {
          setStageDraft(stage);setShowProgression(false);setShowStage(true);
        }}/>
    </StudioDialog>}
    {titleDraft !== null && <StudioDialog title="Edit event name" container={container} compact onClose={() => setTitleDraft(null)}
      disabled={!titleDraft.trim()} onApply={() => { setName(titleDraft.trim()); setSaved(false); setTitleDraft(null); }}>
      <StudioEditorCard title="Event identity"><StudioEditorFields>
        <StudioEditorField label="Event name" wide><input value={titleDraft} onChange={event => setTitleDraft(event.target.value)}/></StudioEditorField>
      </StudioEditorFields></StudioEditorCard>
    </StudioDialog>}
    {showStage && competition && stageDraft && <StudioCompetitionStage event={competition} stage={stageDraft}
      container={container} onClose={() => setShowStage(false)} onApply={stage => { setStageDraft(stage); setShowStage(false); }}/>}
    {showOutcomeColors && competition && stageDraft && <StudioStageStandingsSettings stage={stageDraft} stages={competition.stages}
      container={container} onClose={() => setShowOutcomeColors(false)} onApply={stage => { setStageDraft(stage); setShowOutcomeColors(false); }}/>}
  </div>;
}
