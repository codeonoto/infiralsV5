"use client";

import { useId, useState } from "react";
import { Select } from "radix-ui";
import { CaretDownIcon, CaretUpIcon, CheckIcon } from "@phosphor-icons/react";
import s from "./esports-select.module.css";

export function EsportsSelect({label,value,options,onValueChange}:{label:string;value:string;options:{value:string;label:string;disabled?:boolean}[];onValueChange:(value:string)=>void}) {
  const labelId=useId();
  const [container,setContainer]=useState<HTMLDivElement|null>(null);
  const selected=options.find(option=>option.value===value);
  return <div className={s.field}><span id={labelId}>{label}</span><div ref={setContainer} className={s.control}>
    <Select.Root value={value} onValueChange={onValueChange}>
      <Select.Trigger className={s.trigger} aria-labelledby={labelId}><Select.Value>{selected?.label}</Select.Value><Select.Icon><CaretDownIcon size={16} aria-hidden="true" /></Select.Icon></Select.Trigger>
      <Select.Portal container={container?.closest<HTMLElement>("[data-studio-body]")??container}><Select.Content className={s.menu} position="popper" sideOffset={6} collisionPadding={12}>
        <Select.ScrollUpButton className={s.scroll}><CaretUpIcon size={16} aria-hidden="true" /></Select.ScrollUpButton>
        <Select.Viewport className={s.viewport}>{options.map(option=><Select.Item key={option.value} value={option.value} disabled={option.disabled} className={s.option}><Select.ItemText>{option.label}</Select.ItemText><Select.ItemIndicator className={s.check}><CheckIcon size={15} aria-hidden="true" /></Select.ItemIndicator></Select.Item>)}</Select.Viewport>
        <Select.ScrollDownButton className={s.scroll}><CaretDownIcon size={16} aria-hidden="true" /></Select.ScrollDownButton>
      </Select.Content></Select.Portal>
    </Select.Root>
  </div></div>;
}
