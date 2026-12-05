"use client";

import { useId, useRef } from "react";
import { MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import s from "./esports-section-frame.module.css";

export function EsportsSectionSearch({ label, placeholder, value, onValueChange }: {
  label: string; placeholder?: string; value: string; onValueChange: (value: string) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  return <div className={s.search}>
    <label htmlFor={id}>{label}</label>
    <div className={s.searchControl}>
      <MagnifyingGlassIcon size={16} weight="bold" aria-hidden="true"/>
      <input ref={input} id={id} type="search" value={value} placeholder={placeholder}
        onChange={event => onValueChange(event.target.value)}/>
      {value && <button type="button" aria-label="Clear search" onClick={() => {
        onValueChange("");
        input.current?.focus();
      }}><XIcon size={15} weight="bold" aria-hidden="true"/></button>}
    </div>
  </div>;
}
