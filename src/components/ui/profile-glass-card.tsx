import type { HTMLAttributes } from "react";
import styles from "./profile-glass-card.module.css";

/** Shared frosted surface for the profile's reference-inspired cards. */
export function ProfileGlassCard({ className = "", variant = "standard", ...props }: HTMLAttributes<HTMLDivElement> & { variant?: "standard" | "custom" }) {
  return <div data-profile-glass="true" data-profile-card-style={variant} className={`${styles.card} ${className}`} {...props} />;
}
