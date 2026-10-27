"use client";
import { PlusIcon,MinusIcon } from "@phosphor-icons/react";
import s from "./studio.module.css";
export function StudioNumberInput({label,value,min=0,max,onChange,invalid=false}:{label:string;value:number|null;min?:number;max:number;onChange:(value:number|null)=>void;invalid?:boolean}){
  const outside=value!==null&&(!Number.isInteger(value)||value<min||value>max);
  const step=(amount:number)=>onChange(value===null?min:Math.max(min,Math.min(max,value+amount)));
  return <div className={s.numberStepper}><input type="number" inputMode="numeric" aria-label={label} aria-invalid={invalid||outside||undefined} min={min} max={max} value={value??""} onChange={e=>onChange(e.target.value===""?null:Number(e.target.value))}/><span className={s.stepperButtons}><button type="button" aria-label={"Increase "+label} disabled={value!==null&&value>=max} onClick={()=>step(1)}><PlusIcon size={12} aria-hidden="true"/></button><button type="button" aria-label={"Decrease "+label} disabled={value!==null&&value<=min} onClick={()=>step(-1)}><MinusIcon size={12} aria-hidden="true"/></button></span></div>;
}
