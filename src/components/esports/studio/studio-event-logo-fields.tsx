"use client";

import Image from "next/image";
import { MoonIcon, SunIcon } from "@phosphor-icons/react";
import { replaceStudioArtwork, studioImageBackgrounds, type StudioArtwork } from "@/lib/esports/studio-artwork";
import { StudioImageField } from "./studio-image-field";
import { StudioEditorFields, StudioEditorToggle } from "./studio-editor-ui";
import type { StudioDocument } from "@/lib/esports/studio-model";
import styles from "./studio-image-editor.module.css";

type LogoVariants = { light: string; dark: string };
const tones = [
  { id: "light", label: "Light theme", icon: SunIcon },
  { id: "dark", label: "Dark theme", icon: MoonIcon },
] as const;

export function StudioEventLogoInputs({ eventId, game, logo, variants, artwork, background, disabled, onChange }: {
  eventId: string; game?: string; logo?: string; variants?: LogoVariants; artwork?: Record<string, StudioArtwork>;
  background?: string; disabled?: boolean;
  onChange: (logo?: string, variants?: LogoVariants, artwork?: Record<string, StudioArtwork>) => void;
}) {
  const fallback = logo || variants?.light || variants?.dark || "";
  const separate = Boolean(variants);
  const light = variants?.light || fallback;
  const dark = variants?.dark || fallback;
  return <>
    <StudioEditorToggle label="Use the same logo in both themes" checked={!separate} disabled={disabled} onChange={shared => {
      const current = artwork?.["event-logo"] ?? artwork?.["event-logo-light"] ?? artwork?.["event-logo-dark"];
      if (shared) {
        onChange(light || dark || undefined, undefined, replaceStudioArtwork(artwork, "event-logo",
          artwork?.["event-logo-light"] ?? artwork?.["event-logo-dark"] ?? current));
      } else {
        const both = replaceStudioArtwork(replaceStudioArtwork(artwork, "event-logo-light", current), "event-logo-dark", current);
        onChange(fallback || undefined, { light: fallback, dark: fallback }, both);
      }
    }}/>
    <div className={styles.themePreviews}>
      {tones.map(({ id, label, icon: Icon }) => {
        const src = id === "light" ? light : dark;
        return <figure key={id} data-preview-theme={id}>
          <figcaption><Icon size={16} aria-hidden="true"/>{label}</figcaption>
          <div>{src ? <Image src={src} width={144} height={100} unoptimized alt={label + " logo preview"}/> : <span>No logo</span>}</div>
        </figure>;
      })}
    </div>
    {separate ? <StudioEditorFields>
      {tones.map(({ id, label }) => <StudioImageField key={id} label={label + " logo"} eventId={eventId} game={game}
        value={variants?.[id]} artwork={artwork?.["event-logo-" + id]} disabled={disabled} onChange={(src, edit) => {
          const next = { light: variants?.light || "", dark: variants?.dark || "", [id]: src };
          onChange(next.light || next.dark || undefined, next, replaceStudioArtwork(artwork, "event-logo-" + id, edit));
        }}/>)}
    </StudioEditorFields> : <StudioImageField label="Event logo" eventId={eventId} game={game} value={fallback}
      artwork={artwork?.["event-logo"]} background={background} disabled={disabled} onChange={(src, edit) =>
        onChange(src || undefined, undefined, replaceStudioArtwork(artwork, "event-logo", edit))}/>}
  </>;
}

export function StudioEventLogoFields({ document: d, edit }: { document: StudioDocument; edit: (change: (draft: StudioDocument) => void) => void }) {
  return <StudioEventLogoInputs eventId={d.event.id} game={d.event.game} logo={d.event.logoSrc} variants={d.event.logoVariants}
    background={d.event.logoBackground} artwork={d.artwork} onChange={(logo, variants, artwork) => edit(draft => {
      draft.event.logoSrc = logo;
      draft.event.logoVariants = variants;
      draft.artwork = artwork;
      if (!variants) draft.event.logoBackground = studioImageBackgrounds[artwork?.["event-logo"]?.views.logo?.background ?? "none"];
    })}/>;
}
