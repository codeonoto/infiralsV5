"use client";

import { useId, useState } from "react";
import { Select } from "radix-ui";
import { CaretDownIcon, CaretUpIcon, CheckIcon } from "@phosphor-icons/react";
import s from "./esports-select.module.css";

export function EsportsSelect({ label, value, options, onValueChange, disabled, placeholder = "Select an option", wide, menuAppearance }: {
  label: string; value: string; options: {value: string; label: string; disabled?: boolean}[];
  onValueChange: (value: string) => void; disabled?: boolean; placeholder?: string; wide?: boolean; menuAppearance?: "profile";
}) {
  const labelId=useId();
  const [container,setContainer]=useState<HTMLDivElement|null>(null);
  const selected=options.find(option=>option.value===value);
  const studioBody = container?.closest<HTMLElement>("[data-studio-body]");
  const themed = Boolean(container?.closest("[data-esports-scroll-theme]"));
  const showHeading = menuAppearance === "profile" || Boolean(container?.closest("[data-esports-workspace]"));
  const profileMenu = showHeading || Boolean(studioBody);
  return <div className={s.field} data-wide={wide || undefined} data-profile-select={showHeading || undefined}><span id={labelId}>{label}</span><div ref={setContainer} className={s.control}>
    <Select.Root value={selected ? `:${value}` : ""} onValueChange={value => onValueChange(value.slice(1))} disabled={disabled || !options.length}>
      <Select.Trigger className={s.trigger} aria-labelledby={labelId}><Select.Value placeholder={placeholder}>{selected?.label}</Select.Value><Select.Icon><CaretDownIcon size={16} aria-hidden="true" /></Select.Icon></Select.Trigger>
      <Select.Portal container={studioBody ?? container}><Select.Content className={s.menu}
        data-esports-picker={profileMenu ? "profile" : undefined} data-appearance={profileMenu ? "esports" : undefined}
        data-studio-select={studioBody ? "" : undefined} data-esports-select={themed ? "" : undefined} position="popper" sideOffset={6} collisionPadding={12}>
        {showHeading && <p aria-hidden="true" className="desktop-dropdown-heading">{label}</p>}
        {!themed && <Select.ScrollUpButton className={s.scroll}><CaretUpIcon size={16} aria-hidden="true" /></Select.ScrollUpButton>}
        <Select.Viewport className={s.viewport}>{options.map(option=><Select.Item key={option.value} value={`:${option.value}`} disabled={option.disabled} className={profileMenu ? `${s.option} desktop-dropdown-link` : s.option}><Select.ItemText>{option.label}</Select.ItemText><Select.ItemIndicator className={s.check}><CheckIcon size={15} aria-hidden="true" /></Select.ItemIndicator></Select.Item>)}</Select.Viewport>
        {!themed && <Select.ScrollDownButton className={s.scroll}><CaretDownIcon size={16} aria-hidden="true" /></Select.ScrollDownButton>}
      </Select.Content></Select.Portal>
    </Select.Root>
  </div></div>;
}
