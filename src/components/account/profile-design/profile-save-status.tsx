"use client";
import {FloppyDisk,SpinnerGap} from "@phosphor-icons/react";
import styles from "./profile-save-status.module.css";
export function ProfileSaveStatus({active}:{active?:boolean}) { return active ? <span className={styles.status} role="status"><FloppyDisk size={13} aria-hidden="true"/><SpinnerGap className={styles.spinner} size={13} aria-hidden="true"/>Saving…</span> : null; }
