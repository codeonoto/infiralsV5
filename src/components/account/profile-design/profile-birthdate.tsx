"use client";

import { ProfileDialogContent, ProfileDialogOverlay } from "./profile-dialog";
import { profileDateDisplay } from "./profile-date-display";

import { useState, type ChangeEvent } from "react";
import { Dialog } from "radix-ui";
import { DayPicker, type ChevronProps, type DropdownProps } from "react-day-picker";
import "react-day-picker/style.css";
import { CalendarBlank, CaretLeft, CaretRight, X } from "@phosphor-icons/react";
import { ProfileSelect } from "./profile-form-controls";
import styles from "./profile-identity-dialog.module.css";

// Cnippet's Calendar5 dropdown adapter, restyled for INFIRALS.
// Source and attribution: docs/accounts/profile/THIRD-PARTY-UI.md.
function CalendarDropdown({ options, value, onChange, "aria-label": label }: DropdownProps) {
  return <ProfileSelect label={label ?? "Calendar date"} value={String(value ?? "")} options={(options ?? []).filter(option => !option.disabled).map(option => ({ value: String(option.value), label: option.label }))} onChange={next => onChange?.({ target: { value: next } } as ChangeEvent<HTMLSelectElement>)} />;
}
function CalendarChevron({ orientation }: ChevronProps) { const Icon = orientation === "left" ? CaretLeft : CaretRight; return <Icon size={20} aria-hidden="true" />; }
export function ProfileBirthdate({ value, onChange, hasSavedDate = false, correctionsRemaining = 2 }: { value: string; onChange: (value: string) => void; hasSavedDate?: boolean; correctionsRemaining?: number }) {
  const [open, setOpen] = useState(false);
  const [pendingDate, setPendingDate] = useState(value);
  const [month, setMonth] = useState(new Date(2000, 0, 1));
  const selected = value ? new Date(`${value}T12:00:00`) : undefined;
  const pending = pendingDate ? new Date(`${pendingDate}T12:00:00`) : undefined;
  const today = new Date();
  function show() { setPendingDate(value); setMonth(selected ?? new Date(2000, 0, 1)); setOpen(true); }
  return <Dialog.Root open={open} onOpenChange={setOpen}><Dialog.Trigger className={styles.dateTrigger} id="public-profile-dob" onClick={show}><span>{selected ? profileDateDisplay(value) : "Choose date"}</span><CalendarBlank size={17} aria-hidden="true" /></Dialog.Trigger><Dialog.Portal><ProfileDialogOverlay className={styles.overlay} /><ProfileDialogContent className={`${styles.dialog} ${styles.calendar}`}><div className={styles.heading}><Dialog.Title>Date of birth</Dialog.Title><Dialog.Close aria-label="Close calendar"><X size={18} aria-hidden="true" /></Dialog.Close></div><Dialog.Description>Choose your birthday. Your date of birth stays private.</Dialog.Description><DayPicker className={styles.dayPicker} mode="single" fixedWeeks showOutsideDays captionLayout="dropdown" components={{ Dropdown: CalendarDropdown, Chevron: CalendarChevron }} month={month} onMonthChange={setMonth} startMonth={new Date(1900, 0)} endMonth={today} disabled={{ after: today }} selected={pending} onSelect={date => { if (!date) return; setPendingDate(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`); }} /><div className={styles.dateConfirmation}><strong>{pending ? profileDateDisplay(pendingDate) : "Select your date of birth"}</strong><p>{hasSavedDate ? `${correctionsRemaining} ${correctionsRemaining === 1 ? "correction" : "corrections"} remaining. A correction is counted only when you save your profile.` : "After your first profile save, you can correct this date twice."}</p><div className={styles.actions}><button type="button" onClick={() => setOpen(false)}>Cancel</button><button type="button" className={styles.primary} disabled={!pendingDate || pendingDate === value} onClick={() => { onChange(pendingDate); setOpen(false); }}>Confirm date</button></div></div></ProfileDialogContent></Dialog.Portal></Dialog.Root>;
}
