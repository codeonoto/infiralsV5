import type {OperationLog} from "./operations";
export function logLevel(line:OperationLog):"error"|"warning"|"success"|"info"{
  if(line.level<=3||/\b(error|failed|failure|fatal|panic|exception)\b/i.test(line.message))return "error";
  if(line.level===4||/\b(warn|warning|deprecated)\b/i.test(line.message))return "warning";
  if(/\b(ready|started|completed|success|successful|healthy|done)\b/i.test(line.message))return "success";
  return "info";
}
