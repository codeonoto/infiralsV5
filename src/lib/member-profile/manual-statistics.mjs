import 'server-only';
import * as v from './validation.mjs';
export const manualCountProviders = ['youtube','instagram','x','linkedin','twitch','kick'];
export function manualCountInput(input) {
  v.keys(input,['provider','count','label','url']);
  if(!manualCountProviders.includes(input.provider))v.invalid();
  if(input.count!==null&&(!Number.isSafeInteger(input.count)||input.count<0||input.count>1_000_000_000_000))v.invalid();
  return {provider:input.provider,count:input.count,label:v.text(input.label,1,60),url:v.link(input.provider,input.url)};
}
export function mergeManualCounts(value,rows) {
  if(!value?.connections)return value;
  return {...value,connections:value.connections.map(connection=>{
    const row=rows.find(row=>row.provider===connection.provider&&row.label===connection.label&&row.url===connection.url);
    return row?{...connection,manualCount:Number(row.count)}:connection;
  })};
}
export async function readManualCounts(db,value,subject) {
  const rows=(await db.query('select provider,label,url,count::float8 from member_profile.manual_connection_counts where owner_id=$1',[subject])).rows;
  return mergeManualCounts(value,rows);
}
