import type {OperationsSnapshot} from "./operations";
import type {AdminDestination,AdminTab} from "./overview";

export function operationalFindings(snapshot:OperationsSnapshot){
  const services=new Set(snapshot.services.map(service=>service.id));
  const findings=snapshot.alerts.map(row=>{
    const destination:AdminDestination=services.has(row.code)?{service:row.code,focus:"logs"}:{focus:"resources"};
    const tab:AdminTab=destination.service?"server":"alerts";
    return {...row,tab,destination,kind:"Service or resource" as const};
  }).sort((a,b)=>Number(b.critical)-Number(a.critical));
  const backups=snapshot.backupCheck.issues.map((issue,index)=>{
    const row=issue as {code?:string;message?:string}|null;
    return {
      code:row?.code??`backup-${index}`,message:row?.message??"Backup monitor finding",
      critical:false,tab:"alerts" as const,destination:{focus:"backups" as const},kind:"Backup" as const,
    };
  });
  return [...findings,...backups];
}
