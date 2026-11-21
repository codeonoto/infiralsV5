import type {OperationsSnapshot} from "./operations";

export const trafficPeriods={hour:"Last hour",today:"Today",week:"7 days"} as const;
export type TrafficPeriod=keyof typeof trafficPeriods;

export function readTrafficPeriod(value:string|null):TrafficPeriod{
  return value==="hour"||value==="week"?value:"today";
}

export function trafficForPeriod(traffic:OperationsSnapshot["traffic"],period:TrafficPeriod){
  return traffic.windows?.[period]??(period==="today"?traffic:undefined);
}

export function responseSummary(traffic:OperationsSnapshot["traffic"],period:TrafficPeriod){
  const window=trafficForPeriod(traffic,period);
  if(!window)return null;
  const errors=window.statuses["5xx"]??0;
  return {errors,rate:window.requests>0?errors/window.requests*100:null,partial:!!window.partial};
}
