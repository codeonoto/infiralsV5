"use client";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import styles from "./profile-public-profile.module.css";

export function ProfileRegionPicker({ value, onChange, onValidityChange, previewOnly = false }: {value: string; onChange: (value: string) => void; onValidityChange: (valid: boolean) => void; previewOnly?: boolean}) {
  const listId = useId();
  const [query, setQuery] = useState(value);
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<string[]>([]);
  const [active, setActive] = useState(-1);
  const [status, setStatus] = useState("");
  const ownChange = useRef<string | null>(null);
  useEffect(() => { if (ownChange.current === value) { ownChange.current = null; return; } setQuery(value); setEditing(false); setOpen(false); onValidityChange(true); }, [value, onValidityChange]);
  useEffect(() => {
    if (!editing || query.trim().length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setStatus("Finding regions…");
      try {
        const response = await fetch(previewOnly ? "/api/dev/profile-regions" : "/api/member-profile/regions", {method:"POST", credentials:"same-origin", cache:"no-store", headers:{"Content-Type":"application/json"}, body:JSON.stringify({query}), signal:controller.signal});
        if (!response.ok) throw new Error("Unavailable");
        const body = await response.json();
        if (controller.signal.aborted) return;
        const rows: string[] = body.regions;
        setResults(rows); setActive(-1); setStatus(rows.length ? "Choose a region from the suggestions." : "No match. Try your city, state or country.");
      } catch { if (!controller.signal.aborted) { setResults([]); setStatus("Regions unavailable. Try again; typed addresses cannot be saved."); } }
    }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, editing, previewOnly]);
  function select(label: string) { setQuery(label); setEditing(false); setOpen(false); setStatus(""); onValidityChange(true); ownChange.current = label; onChange(label); }
  function key(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") { setOpen(false); event.preventDefault(); }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); setOpen(true); setActive(current => results.length ? (current + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length : -1); }
    if (event.key === "Enter" && open) { event.preventDefault(); if (active >= 0 && results[active]) select(results[active]); }
  }
  return <div className={styles.regionPicker}><input id="public-profile-location" role="combobox" aria-autocomplete="list" aria-expanded={open && results.length > 0} aria-controls={listId} aria-activedescendant={active >= 0 && open ? `${listId}-${active}` : undefined} aria-describedby="profile-region-status" value={query} maxLength={160} autoComplete="off" placeholder="City, state or country" onFocus={() => { if (editing) setOpen(true); }} onBlur={() => setOpen(false)} onKeyDown={key} onChange={event => { const next = event.target.value; setQuery(next); setEditing(Boolean(next)); setOpen(true); setActive(-1); setResults([]); setStatus(next ? "Choose a region from the suggestions." : ""); onValidityChange(!next); ownChange.current = next; onChange(next); }} />
    {open && results.length > 0 && <ul id={listId} role="listbox" aria-label="Region suggestions" className={styles.regionOptions}>{results.map((label, index) => <li key={label} id={`${listId}-${index}`} role="option" aria-selected={index === active} onPointerDown={event => { event.preventDefault(); select(label); }} onPointerMove={() => setActive(index)}>{label}</li>)}</ul>}
    <p id="profile-region-status" role="status">{status}</p>
  </div>;
}
