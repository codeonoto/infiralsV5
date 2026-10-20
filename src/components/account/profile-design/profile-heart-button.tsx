"use client";

import {useEffect, useId, useRef, useState} from "react";
import {Heart} from "@phosphor-icons/react";
import {profileFetch, ProfileClientError} from "@/lib/member-profile/client";
import {profileToast} from "./profile-toast";
import styles from "./profile-visitor.module.css";

type Hearts = {hearted: boolean; state: "signed-out" | "self" | "member"};

export function ProfileHeartButton({username}: {username: string}) {
  const gradientId = `profile-heart-${useId().replaceAll(":", "")}`;
  const [value, setValue] = useState<Hearts | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const running = useRef(false);
  const generation = useRef(0);
  const endpoint = `/public/${username}/hearts`;
  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      if (running.current) return;
      const current = ++generation.current;
      try {
        const next = await profileFetch<Hearts>(endpoint,"GET",undefined,undefined,controller.signal);
        if (!controller.signal.aborted && current === generation.current) {setValue(next); setFailed(false);}
      } catch {if (!controller.signal.aborted && current === generation.current) setFailed(true);}
    };
    void load();
    window.addEventListener("focus",load);
    return () => {controller.abort(); window.removeEventListener("focus",load);};
  },[endpoint]);

  async function toggle() {
    if (running.current) return;
    if (value?.state === "signed-out") {
      profileToast.info("Please register or sign in before giving a heart."); return;
    }
    generation.current++; running.current = true; setBusy(true);
    try {
      const current = value && !failed ? value : await profileFetch<Hearts>(endpoint,"GET");
      if (current.state === "signed-out") {
        setValue(current); setFailed(false);
        profileToast.info("Please register or sign in before giving a heart."); return;
      }
      const next = await profileFetch<Hearts>(endpoint,"POST",{hearted: !current.hearted});
      setValue(next); setFailed(false);
    } catch (error) {
      if (error instanceof ProfileClientError && error.code === "SESSION_EXPIRED") {
        setValue(previous => previous ? {...previous, state:"signed-out", hearted:false} : null);
        profileToast.info("Please register or sign in before giving a heart.");
      } else {
        setFailed(true);
        profileToast.error("Could not save your heart. Please try again.");
      }
    } finally {running.current = false; setBusy(false);}
  }

  const label = value?.hearted ? "Remove heart" : "Give a heart";
  return <button type="button" className={styles.heartButton} aria-label={label} aria-pressed={value?.hearted ?? false} aria-busy={busy} disabled={busy || (!value && !failed)} onClick={toggle} title={label}>
    <Heart size={24} weight={value?.hearted ? "fill" : "regular"} color={`url(#${gradientId})`} aria-hidden="true">
      <defs><linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#f02835" /><stop offset="100%" stopColor="#ff5ca8" /></linearGradient></defs>
    </Heart>
  </button>;
}
