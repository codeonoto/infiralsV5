/** JSONB order and an optional text field cleared back to blank are not edits. */
export function sameStudioValue(a:unknown,b:unknown):boolean {
  const stable=(value:unknown):unknown=>Array.isArray(value)?value.map(stable):value&&typeof value==="object"?Object.fromEntries(Object.entries(value).filter(([,v])=>v!==undefined&&v!=="").sort(([a],[b])=>a.localeCompare(b)).map(([key,v])=>[key,stable(v)])):value;
  return JSON.stringify(stable(a))===JSON.stringify(stable(b));
}

/** The selected editor stage is navigation, not an unsaved event change. */
export function sameStudioDraft(a:{stageId:string},b:{stageId:string}):boolean {
  return sameStudioValue({...a,stageId:""},{...b,stageId:""});
}
