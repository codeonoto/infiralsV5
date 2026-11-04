"use client";

import { Toaster, toast, type ExternalToast } from "sonner";
import { CheckCircleIcon, InfoIcon, WarningCircleIcon, XIcon } from "@phosphor-icons/react";
import { useEffect, type CSSProperties, type ReactNode } from "react";
import "./site-toaster.css";

export const TOAST_DURATION = 4000;
export type NotificationAction = { label: string; onClick: () => void };
type NotificationOptions = ExternalToast & { closeButtonAriaLabel?: string; actions?: NotificationAction[] };
type Kind = "success" | "info" | "error" | "warning";
let notificationSequence = 0;
let lastToastInteraction: { half: "top" | "bottom"; at: number } | null = null;

function notificationPosition(): NonNullable<ExternalToast["position"]> {
  const mobile = window.matchMedia("(max-width: 767px), (max-width: 1023px) and (pointer: coarse)").matches;
  const recent = lastToastInteraction && Date.now() - lastToastInteraction.at < 30_000 ? lastToastInteraction : null;
  const edge = recent?.half === "top" ? "bottom" : "top";
  return mobile ? `${edge}-center` : recent ? `${edge}-right` : "top-left";
}

function pageTheme(): CSSProperties {
  const profile = document.querySelector<HTMLElement>("main[data-profile-theme], [data-product-visitor], [data-profile-theme]");
  const active = document.activeElement;
  let surface = profile ?? (active instanceof HTMLElement ? active.closest("main, section") : null) ?? document.querySelector("main");
  let background = "rgb(245, 245, 242)";
  while (surface) {
    const color = getComputedStyle(surface).backgroundColor;
    if (color !== "transparent" && color !== "rgba(0, 0, 0, 0)") { background = color; break; }
    surface = surface.parentElement;
  }
  const computed = profile ? getComputedStyle(profile) : null;
  const start = computed?.getPropertyValue("--profile-theme-start").trim() || background;
  const end = computed?.getPropertyValue("--profile-theme-end").trim() || start;
  const rgb = background.match(/[\d.]+/g)?.slice(0, 3).map(Number);
  const dark = profile ? profile.dataset.profileTheme === "dark" : document.documentElement.dataset.siteTheme === "dark" || Boolean(rgb && rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722 < 110);
  return {
    "--toast-page-start": dark && !profile ? "#1c1c1c" : start, "--toast-page-end": dark && !profile ? "#202420" : end,
    "--toast-surface-base": dark ? "#101412" : "white",
    "--toast-border-mix": dark ? "30%" : "12%",
    "--toast-shadow": dark ? "#00000060" : "#1d2c2310",
    "--toast-success": dark ? "#54d99a" : "#17bd78",
    "--toast-info": dark ? "#67ceef" : "#00b5e9",
    "--toast-error": dark ? "#ff8192" : "#ff4260",
    "--toast-warning": dark ? "#f3c363" : "#df990b",
    "--toast-surface-mix": dark ? "90%" : "38%",
    "--toast-text": dark ? "#f5f5ed" : "#30372f",
    "--toast-muted": dark ? "#b8c0b7" : "#737d7a",
    "--toast-grid": dark ? "#ffffff0a" : "#525f6209",
    "--toast-font": computed?.getPropertyValue("--font-profile-card").trim() || "Arial, Helvetica, sans-serif",
    "--profile-text-color": computed?.getPropertyValue("--profile-text-color").trim() || (dark ? "#f5f5ed" : "#30372f"),
    "--profile-control-bg": computed?.getPropertyValue("--profile-control-bg").trim() || (dark ? "#ffffff0b" : "#ffffff40"),
    "--profile-control-border": computed?.getPropertyValue("--profile-control-border").trim() || (dark ? "#ffffff25" : "#a6a88b38"),
    "--font-profile-card": computed?.getPropertyValue("--font-profile-card").trim() || "Arial, Helvetica, sans-serif",
  } as CSSProperties;
}

function Notification({ kind, description, id, theme, onAutoClose, closeLabel }: { kind: Kind; description: ReactNode; id: string | number; theme: CSSProperties; onAutoClose?: ExternalToast["onAutoClose"]; closeLabel: string }) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      toast.dismiss(id);
      onAutoClose?.({ id, description });
    }, TOAST_DURATION);
    return () => window.clearTimeout(timer);
  }, [description, id, onAutoClose]);
  const Icon = kind === "success" ? CheckCircleIcon : kind === "info" ? InfoIcon : WarningCircleIcon;
  const title = { success: "Success", info: "Information", error: "Something needs attention", warning: "Please check" }[kind];
  return <div className="site-toast-stack" data-feedback={kind} style={theme}>
    <div className="site-toast-card" data-feedback={kind}>
    <span className="site-toast-fill" aria-hidden="true" />
    <span className="site-toast-progress" aria-hidden="true" />
    <span className="site-toast-grid" aria-hidden="true" />
    <div className="site-toast-main"><Icon className="site-toast-icon" size={20} aria-hidden="true" />
    <div className="site-toast-copy" role={kind === "error" || kind === "warning" ? "alert" : "status"}><h2>{title}</h2><p>{description}</p></div></div>
    <button className="site-toast-close" type="button" aria-label={closeLabel} onClick={() => toast.dismiss(id)}><XIcon size={16} aria-hidden="true" /></button>
    </div>
  </div>;
}

function showNotification(kind: Kind, description: ReactNode, options?: NotificationOptions) {
  const sequence = ++notificationSequence;
  const id = options?.id ?? `site-notification-${sequence}`;
  const theme = pageTheme();
  // Keep older callers compatible; notifications no longer render action controls.
  const toastOptions = { ...options };
  delete toastOptions.actions;
  return toast.custom(() => <Notification key={sequence} kind={kind} description={description} id={id} theme={theme} onAutoClose={options?.onAutoClose} closeLabel={options?.closeButtonAriaLabel ?? "Dismiss notification"} />, {
    ...toastOptions, id, position: notificationPosition(), duration: Infinity, closeButton: false, className: "site-toast-host",
  });
}

export const notify = {
  success: (description: string, options?: NotificationOptions) => showNotification("success", description, options),
  info: (description: ReactNode, options?: NotificationOptions) => showNotification("info", description, options),
  error: (description: string, options?: NotificationOptions) => showNotification("error", description, options),
  warning: (description: string, options?: NotificationOptions) => showNotification("warning", description, options),
  dismiss: toast.dismiss,
};

export function SiteToaster() {
  useEffect(() => {
    const track = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("[data-sonner-toaster]")) return;
      const bounds = target?.getBoundingClientRect();
      const y = event.detail === 0 && bounds ? bounds.top + bounds.height / 2 : event.clientY;
      lastToastInteraction = { half: y < window.innerHeight / 2 ? "top" : "bottom", at: Date.now() };
    };
    document.addEventListener("click", track, true);
    return () => { document.removeEventListener("click", track, true); lastToastInteraction = null; };
  }, []);
  return <Toaster position="top-left" offset={{ top: 112, bottom: 24, left: 24, right: 24 }} mobileOffset={{ top: 94, bottom: 24, left: 16, right: 16 }} duration={TOAST_DURATION} visibleToasts={3} style={{ "--width": "380px" } as CSSProperties} toastOptions={{ unstyled: true }} />;
}
