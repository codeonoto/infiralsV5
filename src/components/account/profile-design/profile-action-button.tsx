"use client";

import type { ComponentProps } from "react";
import styles from "./profile-action-button.module.css";

export function ProfileActionButton({ className = "", type = "button", variant = "default", ...props }: ComponentProps<"button"> & { variant?: "default" | "compact" }) {
  return <button type={type} className={`${styles.button} ${variant === "compact" ? styles.compact : ""} ${className}`} {...props} />;
}
