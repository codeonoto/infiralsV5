"use client";

import { useId, useRef, useState } from "react";
import { CaretDownIcon, CheckIcon } from "@phosphor-icons/react";
import { Popover } from "radix-ui";
import { teamCountries } from "@/lib/esports/team-countries";
import { teamCountryName } from "@/lib/esports/team-nationality";
import { TeamNationalityFlag } from "./team-nationality-flag";
import s from "./esports-select.module.css";

const options = [{ value:"",label:"Not recorded" },...teamCountries];

export function EsportsCountryPicker({ value, onChange }: { value?:string; onChange:(value?:string)=>void }) {
  const id = useId();
  const [open,setOpen] = useState(false);
  const [query,setQuery] = useState("");
  const [container,setContainer] = useState<HTMLDivElement | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const filter = query.trim().toLowerCase();
  const matches = options.filter(item => [item.value,item.label].some(text => text.toLowerCase().includes(filter)));
  return <div className={s.field}>
    <span id={id}>Team country</span>
    <div ref={setContainer} className={s.control}>
      <Popover.Root open={open} onOpenChange={next => { setOpen(next); if (next) setQuery(""); }}>
        <Popover.Trigger className={s.trigger} type="button" aria-labelledby={id}>
          <span className={s.countryChoice}><TeamNationalityFlag countryCode={value} visible/>{value ? teamCountryName(value) : "Not recorded"}</span>
          <span><CaretDownIcon size={16} aria-hidden="true"/></span>
        </Popover.Trigger>
        <Popover.Portal container={container?.closest<HTMLElement>("[data-studio-dialog]") ?? container}>
        <Popover.Content className={s.countryMenu} aria-label="Choose team country" align="start" sideOffset={6} collisionPadding={12}
          onOpenAutoFocus={event => { event.preventDefault(); search.current?.focus({preventScroll:true}); }}>
          <input ref={search} type="search" aria-label="Search countries" placeholder="Country name or code" value={query}
            onChange={event => setQuery(event.currentTarget.value)} onKeyDown={event => {
              if (event.key === "ArrowDown") { event.preventDefault(); list.current?.querySelector("button")?.focus(); }
            }}/>
          <div ref={list} className={s.countryOptions} role="group" aria-label="Countries">
            {matches.map(item => <button key={item.value} type="button" className={s.countryChoice} aria-pressed={item.value === (value ?? "")}
              onClick={() => { onChange(item.value || undefined); setOpen(false); }}>
              <TeamNationalityFlag countryCode={item.value} visible/>{item.label}
              {item.value === (value ?? "") && <CheckIcon size={15} aria-hidden="true"/>}
            </button>)}
            {matches.length === 0 && <p>No countries match your search.</p>}
          </div>
        </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  </div>;
}
