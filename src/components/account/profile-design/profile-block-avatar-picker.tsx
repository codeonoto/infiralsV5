"use client";

import { useState } from "react";
import Image from "next/image";
import { Dialog } from "radix-ui";
import { Check, SquaresFour, X } from "@phosphor-icons/react";
import { defaultProfileAvatar, profileAvatarBlocks } from "@/lib/profile-avatar.mjs";

import { ProfileActionButton } from "./profile-action-button";
import { ProfileDialogContent, ProfileDialogOverlay } from "./profile-dialog";
import { useProfileRuntime } from "./profile-runtime";
import { profileToast } from "./profile-toast";
import styles from "./profile-block-avatar-picker.module.css";

const avatarURL = (id: string) => `/assets/accounts/block-avatars/${id}.png`;
const blockName = (id: string) => id.split("_").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");

export function ProfileBlockAvatarPicker({ username, current, onChange }: { username: string; current: string; onChange: (block: string) => void }) {
  const runtime = useProfileRuntime();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState("");
  const applying = false;

  function show() {
    const initial = current.startsWith("/assets/accounts/block-avatars/") ? current : runtime?.defaultAvatarURL || defaultProfileAvatar(username);
    setSelected(profileAvatarBlocks.find(id => avatarURL(id) === initial) || profileAvatarBlocks[0]);
    setOpen(true);
  }
  function apply() { if (!selected || runtime?.busy) return; onChange(selected); setOpen(false); profileToast.info("Avatar selected. Save profile to keep this change."); }
  return <><ProfileActionButton onClick={show} disabled={Boolean(runtime?.busy)}><SquaresFour size={15} aria-hidden="true" />Change avatar</ProfileActionButton>
    <Dialog.Root open={open} onOpenChange={value => { if (!applying) setOpen(value); }}><Dialog.Portal><ProfileDialogOverlay /><ProfileDialogContent className={styles.picker} onEscapeKeyDown={event => { if (applying) event.preventDefault(); }}>
      <div className={styles.heading}><Dialog.Title>Choose your avatar</Dialog.Title><Dialog.Close disabled={applying} aria-label="Close avatar picker"><X size={18} aria-hidden="true" /></Dialog.Close></div>
      <Dialog.Description>Pick a Minecraft block. Your selection is applied when you Save profile.</Dialog.Description>
      <div className={styles.blocks} role="group" aria-label="Minecraft block avatars">{profileAvatarBlocks.map(id => <button className={styles.block} key={id} aria-pressed={selected === id} aria-label={blockName(id)} disabled={applying} onClick={() => setSelected(id)}><Image src={avatarURL(id)} width={80} height={80} alt="" unoptimized /><span>{blockName(id)}</span>{selected === id && <Check className={styles.selected} size={17} weight="bold" aria-hidden="true" />}</button>)}</div>
      <div className={styles.actions}><span>{selected ? blockName(selected) : "Select an avatar"}</span><button disabled={applying} onClick={() => setOpen(false)}>Cancel</button><button className={styles.primary} disabled={!selected || applying || Boolean(runtime?.busy)} onClick={() => void apply()}>{applying ? "Preparing…" : "Use avatar"}<Check size={15} aria-hidden="true" /></button></div>
    </ProfileDialogContent></Dialog.Portal></Dialog.Root>
  </>;
}

