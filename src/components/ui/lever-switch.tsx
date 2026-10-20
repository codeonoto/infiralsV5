"use client";

import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import styles from "./lever-switch.module.css";

export type LeverSwitchProps = Omit<ComponentProps<"input">, "type" | "className"> & { className?: string };

/** A native checkbox under the supplied lever assembly, usable inside a label. */
export function LeverSwitch({ className, ...props }: LeverSwitchProps) {
  return <span className={cn("toggle-container", styles.container, className)}>
    <input {...props} className={cn("toggle-input", styles.input)} type="checkbox" />
    <span className={cn("toggle-handle-wrapper", styles.handleWrapper)} aria-hidden="true">
      <span className={cn("toggle-handle", styles.handle)}>
        <span className={cn("toggle-handle-knob", styles.knob)} />
        <span className={cn("toggle-handle-bar-wrapper", styles.barWrapper)}><span className={cn("toggle-handle-bar", styles.bar)} /></span>
      </span>
    </span>
    <span className={cn("toggle-base", styles.base)} aria-hidden="true"><span className={cn("toggle-base-inside", styles.inside)} /></span>
  </span>;
}

// Preserve the supplied component name for existing demo imports.
export const Component = LeverSwitch;
