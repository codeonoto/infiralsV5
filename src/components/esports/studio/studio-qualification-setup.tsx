"use client";

import { useState } from "react";
import type { Competition, CompetitionStage } from "@/lib/esports/competition";
import { competitionStageEdges, competitionStagePaths } from "@/lib/esports/competition-progression";
import { competitionStageBoards } from "@/lib/esports/competition-standings";
import { EsportsSelect } from "../esports-select";
import { QualificationPaths } from "../qualification-paths";
import { CompetitionTeamName } from "../competition-team-name";
import { StudioEditorButton, StudioEditorCard, StudioEditorFields, StudioEditorTable } from "./studio-editor-ui";

export function StudioQualificationSetup({ event, change, onEdit }: {
  event: Competition; change: (field:"progressionFinalStageId",value:string | undefined) => void; onEdit:(stage:CompetitionStage) => void;
}) {
  const [preview,setPreview] = useState(false);
  const paths = competitionStagePaths(event.stages,event.progressionFinalStageId);
  const stageName = (id:string) => event.stages.find(stage => stage.id === id)?.name ?? id;
  const edges = competitionStageEdges(event.stages);
  const destinations = event.stages.filter(stage => edges.some(edge => edge.to === stage.id) && !edges.some(edge => edge.from === stage.id));
  const options = destinations.map(stage => ({value:stage.id,label:stage.name}));
  if (event.progressionFinalStageId && !options.some(option => option.value === event.progressionFinalStageId)) {
    options.push({value:event.progressionFinalStageId,label:stageName(event.progressionFinalStageId)});
  }
  return <>
    <StudioEditorCard title="Diagram settings">
      <StudioEditorFields>
        <EsportsSelect label="Finals destination" menuAppearance="profile" value={event.progressionFinalStageId ?? "auto"}
          options={[{value:"auto",label:"Automatic"},...options]}
          onValueChange={id => change("progressionFinalStageId",id === "auto" ? undefined : id)}/>
      </StudioEditorFields>
      <p>The viewer opens here first. Connect stages with qualification routes to make them available as destinations.</p>
    </StudioEditorCard>
    <StudioEditorCard title="Stages and qualification routes" actions={paths.length > 0 &&
      <StudioEditorButton onClick={() => setPreview(value => !value)}>{preview ? "Hide preview" : "Preview diagram"}</StudioEditorButton>}>
      {preview && paths.length > 0 && <QualificationPaths destinations={paths} node={stageName} stageName={stageName}
        selected={() => false} teamCount={event.teams.length}
        stageTeams={id => [...(event.stages.find(stage => stage.id === id)?.groups ?? []).flatMap(group => group.teamIds),
          ...competitionStageBoards(event,id).flatMap(board => board.rows.map(row => row.teamId))]}
        team={id => <CompetitionTeamName event={event} id={id}/>}/>}
      <StudioEditorTable label="Qualification stages"><table>
        <thead><tr><th scope="col">Stage</th><th scope="col">Routes</th><th scope="col">Actions</th></tr></thead>
        <tbody>{event.stages.map(stage => <tr key={stage.id}>
          <th scope="row">{stage.name}</th>
          <td>{edges.some(edge => edge.from === stage.id) ? <ul>
            {edges.filter(edge => edge.from === stage.id).map((edge,index) => <li key={index}>
              <strong>{stageName(edge.to)}</strong> · {edge.label}
            </li>)}
          </ul> : "—"}</td>
          <td><StudioEditorButton onClick={() => onEdit(stage)} aria-label={`Edit routes for ${stage.name}`}>Edit stage</StudioEditorButton></td>
        </tr>)}</tbody>
      </table></StudioEditorTable>
      <p>Use Edit stage to assign groups, advancement slots and confirmed qualifiers. Publish the event to update the public diagram.</p>
    </StudioEditorCard>
  </>;
}
