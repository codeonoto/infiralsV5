"use client";

import { Select } from "radix-ui";
import { CaretDownIcon, CheckIcon } from "@phosphor-icons/react";
import h from "./guides-home.module.css";

type Option<T extends string> = { value: T; label: string };

export function LibrarySelect<T extends string>({ id, label, value, options, onValueChange }: {
  id: string;
  label: string;
  value: T;
  options: readonly Option<T>[];
  onValueChange: (value: T) => void;
}) {
  return <div className={h.selectField}>
    <label id={`${id}-label`} htmlFor={id}>{label}</label>
    <Select.Root value={value} onValueChange={next => onValueChange(next as T)}>
      <Select.Trigger id={id} className={h.selectTrigger} aria-labelledby={`${id}-label`}>
        <Select.Value /><Select.Icon><CaretDownIcon size={16} aria-hidden="true" /></Select.Icon>
      </Select.Trigger>
      <Select.Content className={h.selectMenu} position="popper" sideOffset={7} collisionPadding={16}>
        <Select.Viewport>{options.map(option => <Select.Item className={h.selectOption} value={option.value} key={option.value}>
          <Select.ItemText>{option.label}</Select.ItemText><Select.ItemIndicator><CheckIcon size={16} aria-hidden="true" /></Select.ItemIndicator>
        </Select.Item>)}</Select.Viewport>
      </Select.Content>
    </Select.Root>
  </div>;
}
