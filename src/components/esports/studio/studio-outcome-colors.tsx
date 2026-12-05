"use client";

import { useState } from "react";
import type { CompetitionStage, StageStandingsDisplay, StandingsDivision } from "@/lib/esports/competition";
import { standingsDisplayIssues } from "@/lib/esports/competition-validation.mjs";
import { standingOutcomeColor, standingRouteBadge, type StandingOutcome } from "@/lib/esports/standings-context";
import { StandingOutcomeBadge } from "../standing-outcome-badge";
import { EsportsSelect } from "../esports-select";
import { StudioDialog } from "./studio-dialog";
import { StudioEditorButton, StudioEditorCard, StudioEditorField, StudioEditorFields, StudioEditorNotice, StudioEditorToggle } from "./studio-editor-ui";
import s from "./studio-competition-editor.module.css";

export function StudioOutcomeColor({ label, outcome, onChange }: {
  label: string; outcome: StandingOutcome; onChange: (value?: string) => void;
}) {
  const color = standingOutcomeColor(outcome);
  return <div className={s.outcomeColor} role="group" aria-label={label}>
    <label className={s.outcomeColorPicker}>
      <span>{label}</span>
      <span><input type="color" aria-label={label} value={color} onChange={e => onChange(e.currentTarget.value)}/>
        <code aria-hidden="true">{color.toUpperCase()}</code></span>
    </label>
    <StandingOutcomeBadge outcome={outcome}/>
    <StudioEditorButton disabled={!outcome.color} onClick={() => onChange(undefined)}>Use default</StudioEditorButton>
  </div>;
}

export function StudioStageStandingsSettings({ stage, stages, container, onClose, onApply }: {
  stage: CompetitionStage; stages: CompetitionStage[]; container: HTMLElement | null;
  onClose: () => void; onApply: (stage: CompetitionStage) => void;
}) {
  const [routes,setRoutes] = useState(stage.advancement);
  const [eliminatedBadgeColor,setEliminatedBadgeColor] = useState(stage.eliminatedBadgeColor);
  const [display,setDisplay] = useState<StageStandingsDisplay>(stage.standingsDisplay ?? {mode:"divisions"});
  const [error,setError] = useState("");
  const names = new Map(stages.map(item => [item.id,item.name]));
  const divisions = display.divisions ?? [];
  const smash = display.smash;
  const nextRank = Math.max(0,...divisions.map(row => row.toRank))+1;
  function editDivision(index:number,patch:Partial<StandingsDivision>) {
    setDisplay(current => ({...current,divisions:(current.divisions ?? []).map((row,i) => i === index ? {...row,...patch} : row)}));
  }
  return <StudioDialog title="Points Table outcomes" container={container} onClose={onClose}
    onApply={() => {
      const standingsDisplay = {...display,
        divisions:divisions.length ? divisions.map(row => ({...row,label:row.label.trim()})).sort((a,b) => a.fromRank-b.fromRank) : undefined,
        smash:smash && {...smash,label:smash.label.trim()},
      };
      const [issue] = standingsDisplayIssues(standingsDisplay);
      if (issue) { setError(issue); return; }
      onApply({...stage,advancement:routes,eliminatedBadgeColor,standingsDisplay});
    }} applyLabel="Apply to draft">
    <StudioEditorCard title={stage.name}>
      <EsportsSelect label="Display outcomes as" value={display.mode}
        options={[{value:"divisions",label:"Rank dividers"},{value:"badges",label:"Team tags"},{value:"none",label:"Hide outcomes"}]}
        onValueChange={mode => { setDisplay(current => ({...current,mode:mode as StageStandingsDisplay["mode"]})); setError(""); }}/>
    </StudioEditorCard>
    {display.mode === "divisions" && <>
      <StudioEditorCard title="Rank divisions" actions={<StudioEditorButton disabled={divisions.length >= 32 || nextRank > 200} onClick={() => {
        setDisplay(current => ({...current,divisions:[...(current.divisions ?? []),{fromRank:nextRank,toRank:nextRank,label:""}]}));
      }}>Add division</StudioEditorButton>}>
        <p>The message appears below the last rank in each range.</p>
        {divisions.map((row,index) => <fieldset key={index} className={s.groupFields}>
          <legend>Division {index+1}</legend>
          <StudioEditorFields>
            <StudioEditorField label="From rank"><input type="number" min={1} max={200} value={row.fromRank || ""} onChange={e => editDivision(index,{fromRank:Number(e.currentTarget.value)})}/></StudioEditorField>
            <StudioEditorField label="To rank"><input type="number" min={1} max={200} value={row.toRank || ""} onChange={e => editDivision(index,{toRank:Number(e.currentTarget.value)})}/></StudioEditorField>
            <StudioEditorField label="Divider message" hint="For example, Advance to Grand Finals." wide><input value={row.label} maxLength={100} onChange={e => editDivision(index,{label:e.currentTarget.value})}/></StudioEditorField>
            <StudioEditorField label="Divider color"><input className={s.divisionSwatch} type="color" value={row.color ?? "#238653"} onChange={e => editDivision(index,{color:e.currentTarget.value})}/></StudioEditorField>
          </StudioEditorFields>
          <StudioEditorButton emphasis="danger" onClick={() => setDisplay(current => ({...current,divisions:divisions.filter((_,i) => i !== index)}))}>Remove division</StudioEditorButton>
        </fieldset>)}
      </StudioEditorCard>
      <StudioEditorCard title="Smash Point" actions={<StudioEditorToggle label="Show Smash Point divider" checked={!!smash}
        onChange={enabled => setDisplay(current => ({...current,smash:enabled ? {points:0,label:"Smash Point eligible"} : undefined}))}/>}>
        {smash && <StudioEditorFields>
          <StudioEditorField label="Points target"><input type="number" min={1} max={100000} value={smash.points || ""} onChange={e => setDisplay({...display,smash:{...smash,points:Number(e.currentTarget.value)}})}/></StudioEditorField>
          <StudioEditorField label="Divider message"><input value={smash.label} maxLength={100} onChange={e => setDisplay({...display,smash:{...smash,label:e.currentTarget.value}})}/></StudioEditorField>
          <StudioEditorField label="Divider color"><input className={s.divisionSwatch} type="color" value={smash.color ?? "#a67822"} onChange={e => setDisplay({...display,smash:{...smash,color:e.currentTarget.value}})}/></StudioEditorField>
        </StudioEditorFields>}
      </StudioEditorCard>
    </>}
    {display.mode === "badges" && <StudioEditorCard title="Team tag colors">
      {routes?.map((route,index) => {
        const name = names.get(route.targetStageId);
        if (!name) return null;
        const tone = standingRouteBadge(route.standingsBadge,name);
        if (tone === "hidden") return null;
        return <StudioOutcomeColor key={index} label={`${name} badge color`} outcome={{
          label:name,tone,color:route.standingsBadgeColor,
        }} onChange={color => setRoutes(items => items?.map((item,i) => i === index ? {...item,standingsBadgeColor:color} : item))}/>;
      })}
      <StudioOutcomeColor label="Eliminated badge color" outcome={{label:"Eliminated",tone:"eliminated",color:eliminatedBadgeColor}}
        onChange={setEliminatedBadgeColor}/>
    </StudioEditorCard>}
    {error && <StudioEditorNotice error>{error}</StudioEditorNotice>}
  </StudioDialog>;
}
