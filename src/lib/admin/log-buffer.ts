import type {OperationLog} from "./operations";
export function appendLog(lines:OperationLog[],line:OperationLog,limit=250){
  if(!Number.isFinite(line.level)||typeof line.message!=="string"||line.message.length>280)return lines;
  if(lines.some(row=>row.at===line.at&&row.level===line.level&&row.message===line.message))return lines;
  return [...lines,{at:line.at,level:line.level,message:line.message}].slice(-limit);
}
