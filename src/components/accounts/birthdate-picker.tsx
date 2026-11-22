"use client";

import { useState, type ChangeEvent } from "react";
import { Dialog, Select } from "radix-ui";
import { CalendarBlank, CaretDown, CaretLeft, CaretRight, CaretUp, Check, X } from "@phosphor-icons/react";
import { DayPicker, type ChevronProps, type DropdownProps } from "react-day-picker";
import "react-day-picker/style.css";
import styles from "./birthdate-picker.module.css";

function Chevron({ orientation }: ChevronProps) {
  const Icon = orientation === "left" ? CaretLeft : orientation === "right" ? CaretRight : CaretDown;
  return <Icon size={18} aria-hidden="true" />;
}

function dateValue(date: Date) {
  return `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function CalendarDropdown({ options, value, onChange, "aria-label": label, disabled }: DropdownProps) {
  return <Select.Root value={String(value)} disabled={disabled} onValueChange={next => onChange?.({ target: { value: next } } as ChangeEvent<HTMLSelectElement>)}>
    <Select.Trigger className={styles.dropdownTrigger} aria-label={label ?? "Calendar date"}><Select.Value /><Select.Icon><CaretDown size={15} aria-hidden="true" /></Select.Icon></Select.Trigger>
    <Select.Portal><Select.Content className={`accounts-calendar-surface ${styles.dropdownMenu}`} position="popper" sideOffset={6} collisionPadding={16}>
      <Select.ScrollUpButton className={styles.dropdownScroll}><CaretUp size={16} aria-hidden="true" /></Select.ScrollUpButton>
      <Select.Viewport className={styles.dropdownViewport}>{options?.map(option => <Select.Item key={option.value} value={String(option.value)} disabled={option.disabled} className={styles.dropdownOption}><Select.ItemText>{option.label}</Select.ItemText><Select.ItemIndicator><Check size={15} aria-hidden="true" /></Select.ItemIndicator></Select.Item>)}</Select.Viewport>
      <Select.ScrollDownButton className={styles.dropdownScroll}><CaretDown size={16} aria-hidden="true" /></Select.ScrollDownButton>
    </Select.Content></Select.Portal>
  </Select.Root>;
}

export function BirthdatePicker({ value, onChange, disabled, invalid, describedBy, max, id = "profile-dob", directEntry = false }: {
  value: string; onChange: (value: string) => void; disabled: boolean;
  invalid: boolean; describedBy: string; max: string; id?: string; directEntry?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<Date>();
  const [month, setMonth] = useState(new Date(2000, 0, 1));
  const today = new Date(`${max}T12:00:00`);
  const selected = value ? new Date(`${value}T12:00:00`) : undefined;
  function show(next: boolean) {
    if (next) { setPending(selected); setMonth(selected ?? new Date(2000, 0, 1)); }
    setOpen(next);
  }
  return <Dialog.Root open={open} onOpenChange={show}>
    <div className={styles.field}>
      <input id={id} name="dob" type="date" autoComplete="bday" required min="0001-01-01" max={max} value={value} disabled={disabled} aria-invalid={invalid} aria-describedby={describedBy} aria-haspopup={directEntry ? undefined : "dialog"} onChange={event => onChange(event.target.value)} onClick={directEntry ? undefined : event => { event.preventDefault(); show(true); }} onKeyDown={event => { if ((!directEntry && event.key === "Enter") || (event.altKey && event.key === "ArrowDown")) { event.preventDefault(); show(true); } }} />
      <Dialog.Trigger asChild><button type="button" className={styles.trigger} disabled={disabled} aria-label="Open date of birth calendar"><CalendarBlank size={21} aria-hidden="true" /></button></Dialog.Trigger>
    </div>
    <Dialog.Portal><Dialog.Overlay className={styles.overlay} /><Dialog.Content className={`accounts-calendar-surface ${styles.dialog}`}>
      <header className={styles.header}><span className={styles.icon}><CalendarBlank size={23} aria-hidden="true" /></span><Dialog.Close className={styles.close} aria-label="Close calendar"><X size={20} aria-hidden="true" /></Dialog.Close></header>
      <Dialog.Title className={styles.title}>Your date of birth</Dialog.Title>
      <Dialog.Description className={styles.description}>Pick your month, year and day. This stays private.</Dialog.Description>
      <DayPicker className={styles.calendar} mode="single" captionLayout="dropdown" navLayout="after" fixedWeeks showOutsideDays month={month} onMonthChange={setMonth} startMonth={new Date(1900, 0, 1)} endMonth={today} disabled={{ after: today }} selected={pending} onSelect={setPending} components={{ Chevron, Dropdown: CalendarDropdown }} />
      <footer className={styles.footer}><div className={styles.selection}><span>Selected date</span><strong aria-live="polite">{pending ? pending.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "Choose a day"}</strong></div><div className={styles.actions}><Dialog.Close asChild><button type="button">Cancel</button></Dialog.Close><button type="button" disabled={!pending} onClick={() => { if (pending) { onChange(dateValue(pending)); setOpen(false); } }}><Check size={17} aria-hidden="true" />Confirm date</button></div></footer>
    </Dialog.Content></Dialog.Portal>
  </Dialog.Root>;
}
