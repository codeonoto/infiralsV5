"use client";

import { Select } from "radix-ui";
import { CaretDownIcon, CheckIcon } from "@phosphor-icons/react";
import c from "./content.module.css";
import theme from "./themes.module.css";

export function ContentSelect({ id, label, value, options, onValueChange, topic }: { id: string; label: string; value: string; options: { value: string; label: string }[]; onValueChange: (value: string) => void; topic: string }) {
  return <div className={c.sortField}><label htmlFor={id}>{label}</label><Select.Root value={value} onValueChange={onValueChange}>
    <Select.Trigger id={id} className={c.sortTrigger} aria-label={label}><Select.Value>{options.find(option => option.value === value)?.label}</Select.Value><Select.Icon><CaretDownIcon size={16} aria-hidden="true" /></Select.Icon></Select.Trigger>
    <Select.Portal><Select.Content className={c.sortMenu + " " + theme.theme} data-topic={topic} position="popper" sideOffset={8} align="end"><Select.Viewport>{options.map(option => <Select.Item className={c.sortOption} value={option.value} key={option.value}><Select.ItemText>{option.label}</Select.ItemText><Select.ItemIndicator><CheckIcon size={16} aria-hidden="true" /></Select.ItemIndicator></Select.Item>)}</Select.Viewport></Select.Content></Select.Portal>
  </Select.Root></div>;
}
