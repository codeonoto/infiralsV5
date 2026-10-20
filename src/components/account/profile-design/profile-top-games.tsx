"use client";
import {closestGameSlot,directionalGameSlot} from "./profile-game-order";
import {ProfileSaveStatus} from "./profile-save-status";
import {useProfileRuntime} from "./profile-runtime";

import { useRef, useState } from "react";
import Image from "next/image";
import { Popover } from "radix-ui";
import { ArrowCounterClockwise, Check, Minus, Plus } from "@phosphor-icons/react";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import { reorderGames } from "./dashboard-model";
import { libraryGame, type LibraryRecord } from "./profile-games-model";
import styles from "./profile-top-games.module.css";

export function ProfileTopGames({ records, selectedIds, onSave, controlled = false }: { records: LibraryRecord[]; selectedIds: string[]; onSave: (ids: string[]) => void; controlled?: boolean }) {
  const runtime=useProfileRuntime();
  const saved = [...new Set(selectedIds)].filter(id => records.some(record => record.gameId === id)).slice(0, 6);
  const savedKey = JSON.stringify(saved);
  const [edit, setEdit] = useState({ base: savedKey, ids: saved });
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const gesture = useRef<{ id: string; x: number; y: number } | null>(null);
  const [drag, setDrag] = useState<{ id: string | null; x: number; y:number }>({ id: null, x: 0, y:0 });
  const buttons = useRef<Record<string, HTMLButtonElement | null>>({});
  const draft = (edit.base === savedKey ? edit.ids : saved).filter(id => records.some(record => record.gameId === id));
  const dirty = JSON.stringify(draft) !== savedKey;
  const eligible = records.filter(record => record.favorite && !draft.includes(record.gameId));
  function slotPositions(exclude:string) {return draft.filter(id=>id!==exclude).flatMap(id=>{const rect=buttons.current[id]?.getBoundingClientRect();return rect?[{id,x:rect.left+rect.width/2,y:rect.top+rect.height/2}]:[];});}
  function change(ids: string[]) { if (controlled) onSave(ids); else setEdit({ base: savedKey, ids }); }
  function move(from: string, to: string) {
    const next = reorderGames(draft, from, to);
    if (next === draft) return;
    change(next);
    setMessage(`Position ${next.indexOf(from) + 1} of ${next.length}. Changes save automatically.`);
    requestAnimationFrame(() => buttons.current[from]?.focus());
  }
  return <ProfileGlassCard className={styles.card} role="region" aria-label="Edit fav games">
    <header><h2>Edit fav games</h2><ProfileSaveStatus active={runtime?.favoriteSaving}/><div className={styles.controls}>
      <Popover.Root open={open} onOpenChange={setOpen}><Popover.Trigger aria-label="Add a favorite to favorite games" disabled={draft.length === 6}><Plus size={13} aria-hidden="true" /></Popover.Trigger><Popover.Portal><Popover.Content className={styles.picker} side="top" align="end" sideOffset={8} collisionPadding={12} aria-label="Favorite games for favorite games"><strong>Add from Favorites</strong>{eligible.length ? eligible.map(record => { const game = libraryGame(record)!; return <button key={record.gameId} onClick={() => { if (draft.length < 6) change([...draft, record.gameId]); setOpen(false); }}><Image src={game.icon} alt="" width={30} height={30} unoptimized /><span>{game.name}</span><Plus size={14} aria-hidden="true" /></button>; }) : <p>Star a game in your library to add it here.</p>}</Popover.Content></Popover.Portal></Popover.Root>
      {!controlled && <button aria-label="Discard favorite game changes" disabled={!dirty} onClick={() => { change(saved); setMessage("Changes discarded."); }}><ArrowCounterClockwise size={12} aria-hidden="true" /></button>}
      {!controlled && <button className={styles.save} aria-label="Save favorite games" disabled={!dirty} onClick={() => { onSave(draft); setEdit({ base: JSON.stringify(draft), ids: draft }); setMessage("Edit fav games saved to Overview."); }}><Check size={12} aria-hidden="true" />Save</button>}
    </div></header>
    <div className={styles.slots} role="list" aria-label="Favorite game order">{Array.from({ length: 6 }, (_, index) => { const id = draft[index]; const record = records.find(record => record.gameId === id); const game = record && libraryGame(record); return game ? <div key={id} className={styles.slot} role="listitem" data-dragging={drag.id === id} style={{ transform: drag.id === id ? `translate(${drag.x}px, ${drag.y}px)` : undefined, zIndex: drag.id === id ? 2 : undefined }}>
      <button className={styles.game} ref={node => { buttons.current[id] = node; }} aria-label={`Reorder ${game.name}, position ${index + 1}. Use arrow keys to reorder.`} title={game.name} onPointerDown={event => { if (event.button !== 0) return; gesture.current = { id, x: event.clientX, y: event.clientY }; event.currentTarget.setPointerCapture(event.pointerId); }} onPointerMove={event => { const start = gesture.current; if (start?.id === id && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5) setDrag({ id, x: event.clientX - start.x, y:event.clientY - start.y }); }} onPointerCancel={() => { gesture.current = null; setDrag({ id: null, x: 0, y:0 }); }} onPointerUp={event => {
        const start = gesture.current;
        if (start?.id === id && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5) {
          const target=closestGameSlot({x:event.clientX,y:event.clientY},slotPositions(id));
          if(target)move(id,target);
        }
        gesture.current = null; setDrag({ id: null, x: 0, y:0 });
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      }} onKeyDown={event => { if (!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key)) return; event.preventDefault(); const rect = event.currentTarget.getBoundingClientRect(); const target=directionalGameSlot({x:rect.left+rect.width/2,y:rect.top+rect.height/2},slotPositions(id),event.key); if(target)move(id,target); }}><Image src={game.icon} alt={game.name} width={40} height={40} unoptimized draggable={false} /></button>
      <button className={styles.remove} aria-label={`Remove ${game.name} from favorite games`} onClick={() => { change(draft.filter(value => value !== id)); setMessage(`${game.name} removed. Save to update Overview.`); }}><Minus size={10} aria-hidden="true" /></button>
    </div> : <div key={"empty-" + index} className={styles.empty} role="listitem" aria-label={"Empty favorite game slot " + (index + 1)} />; })}</div>
    <span className={styles.status} role="status">{message}</span>
  </ProfileGlassCard>;
}
