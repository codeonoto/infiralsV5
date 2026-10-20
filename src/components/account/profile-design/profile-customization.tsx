"use client";
import {ProfileCharacterArtwork} from "./profile-character-artwork";

import { useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, ArrowsClockwise, Check, ImageSquare, MagnifyingGlass, Plus, Sun, Moon, Crosshair, Cube, SquaresFour } from "@phosphor-icons/react";
import { sameCharacter } from "./profile-save-scopes";
import { ProfileImageEditor } from "./profile-avatar-editor";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import { defaultProfileTheme, profileCharacters, type ProfileCharacter, type ProfileTheme } from "./profile-editor-model";
import styles from "./profile-owner-panels.module.css";
import { ProfileActionButton } from "./profile-action-button";
import { ProfileGradientPicker } from "./profile-gradient-picker";
import { useProfileRuntime } from "./profile-runtime";
import { profileToast } from "./profile-toast";

const categories = [{ name: "VALORANT", label: "Valorant", Icon: Crosshair }, { name: "Minecraft", label: "Minecraft", Icon: Cube }, { name: "Others", label: "Others", Icon: SquaresFour }];

export function ProfileCustomization({ theme, onThemeChange, character, onCharacterChange, profilePanel, connectionsPanel, favoritePanel, musicPanel, headingAction, characterDirty = false, onCharacterSave, onCharacterCancel, initialTab = "profile" }: { theme: ProfileTheme; onThemeChange: (theme: ProfileTheme) => void; character: ProfileCharacter; onCharacterChange: (character: ProfileCharacter) => void; profilePanel?: ReactNode; connectionsPanel?: ReactNode; favoritePanel?: ReactNode; musicPanel?: ReactNode; headingAction?: ReactNode; characterDirty?: boolean; onCharacterSave?: () => void; onCharacterCancel?: () => void; initialTab?: string }) {
  const [publicTab, setPublicTab] = useState(initialTab);
  const runtime = useProfileRuntime();
  const [category, setCategory] = useState(character.id === "custom" ? "Custom" : "VALORANT");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [customArt, setCustomArt] = useState<ProfileCharacter | null>(character.id === "custom" ? character : null);
  function navigate(next: string) { setCategory(next); setPage(0); }
  function useCustom(src: string) { const art = { id: "custom", name: "Custom character", category: "Custom", src }; setCustomArt(art); onCharacterChange(art); }
  const displayedCustom = character.id === "custom" ? character : customArt;
  const options = category === "Custom" ? displayedCustom ? [displayedCustom] : [] : profileCharacters.filter(item => category === "Search" ? `${item.name} ${item.category}`.toLowerCase().includes(search.toLowerCase()) : item.category === category);
  const pageSize = profilePanel ? 2 : 3;
  const pages = Math.max(1, Math.ceil(options.length / pageSize));
  const currentPage = Math.min(page, pages - 1);
  const visible = options.slice(currentPage * pageSize, currentPage * pageSize + pageSize);
  return <section className={`${styles.workspace} ${profilePanel ? styles.publicWorkspace : ""}`} aria-labelledby="customization-title" data-public-tab={publicTab}>
    <header className={styles.heading}><h1 id="customization-title">{profilePanel ? "Public profile" : "Customization"}</h1><div className={styles.visitorAction}>{headingAction}</div></header>
    {profilePanel && <div className={styles.publicTabs} data-profile-selection aria-label="Public profile panels">{["profile", "character", "connections", "appearance", "music"].map(tab => <button key={tab} aria-pressed={publicTab === tab} onClick={() => setPublicTab(tab)}>{tab[0].toUpperCase() + tab.slice(1)}</button>)}</div>}
    <div className={`${styles.customGrid} ${profilePanel ? styles.publicGrid : ""}`}>
      {profilePanel && <div className={styles.publicIdentity}>{profilePanel}</div>}
      {connectionsPanel && <div className={styles.publicConnections}>{connectionsPanel}</div>}
      <ProfileGlassCard className={styles.characterCard}>
        <div className={styles.cardTitle}><h2>Character</h2><span>{character.name}</span></div>
        <div className={styles.characterBrowser}>
          <nav className={styles.characterMenu} aria-label="Character library">
            <button aria-pressed={category === "Custom"} onClick={() => navigate("Custom")}><Plus size={16} aria-hidden="true" />Custom</button>
            <button aria-pressed={category === "Search"} onClick={() => navigate("Search")}><MagnifyingGlass size={16} aria-hidden="true" />Search</button>
            <div className={styles.menuDivider} />
            {categories.map(({ name, label, Icon }) => <button key={name} aria-pressed={category === name} onClick={() => navigate(name)}><Icon size={15} aria-hidden="true" /><span>{label}</span></button>)}
          </nav>
          <div className={styles.characterResults}>
            {category === "Search" && <label className={styles.characterSearch}><MagnifyingGlass size={15} aria-hidden="true" /><input type="search" value={search} onChange={event => { setSearch(event.target.value); setPage(0); }} placeholder="Search characters" aria-label="Search characters" /></label>}
            <div className={styles.characterGallery}>{visible.map(item => <button className={styles.characterOption} key={item.id} disabled={Boolean(runtime && item.id !== "custom" && !runtime.galleryIds.includes(item.id))} title={runtime && item.id !== "custom" && !runtime.galleryIds.includes(item.id) ? "This gallery character is not available in the saved catalog yet" : undefined} aria-pressed={sameCharacter(character, item)} onClick={() => onCharacterChange(item)}><ProfileCharacterArtwork key={item.src} src={item.src!} alt={item.name}/><strong>{item.name}</strong>{sameCharacter(character, item) && <span className={styles.selected}><Check size={15} aria-hidden="true" /></span>}</button>)}
              {category === "Custom" && !displayedCustom && <ProfileImageEditor kind="character" onChange={useCustom} />}
            </div>
          </div>
        </div>
            <footer className={styles.characterPagination}>{category === "Custom" && displayedCustom ? <ProfileImageEditor kind="character" hasPhoto onChange={useCustom} /> : <span>{currentPage + 1} / {pages}</span>}<div className={styles.characterFooterActions}>{characterDirty && <><ProfileActionButton variant="compact" className={styles.characterFooterButton} onClick={onCharacterCancel}>Cancel</ProfileActionButton><ProfileActionButton variant="compact" className={styles.characterFooterButton} onClick={onCharacterSave}><Check size={16} aria-hidden="true" />Save character</ProfileActionButton></>}<ProfileActionButton variant="compact" className={styles.characterFooterButton} aria-label="No character" aria-pressed={character.src === null} onClick={() => onCharacterChange({ id: "none", name: "No character", category, src: null })}><ImageSquare size={16} aria-hidden="true" /><span>No character</span></ProfileActionButton><ProfileActionButton variant="compact" className={styles.characterFooterButton} aria-label="Reset character" onClick={() => { onCharacterChange(runtime ? { id: "none", name: "No character", category: "Others", src: null } : profileCharacters[0]); navigate("VALORANT"); }}><ArrowsClockwise size={16} aria-hidden="true" /><span>Reset</span></ProfileActionButton><button aria-label="Previous character page" disabled={currentPage === 0} onClick={() => setPage(value => value - 1)}><ArrowLeft size={17} aria-hidden="true" /></button><button aria-label="Next character page" disabled={currentPage >= pages - 1} onClick={() => setPage(value => value + 1)}><ArrowRight size={17} aria-hidden="true" /></button></div></footer>
      </ProfileGlassCard>
      <div className={styles.musicFavoritesColumn}>
      {musicPanel && <div className={styles.musicPanel}>{musicPanel}</div>}
      {favoritePanel && <div className={styles.favoritePanel}>{favoritePanel}</div>}
      <div className={styles.appearancePanel}><ProfileGlassCard className={styles.appearanceCard} aria-label="Profile appearance"><div className={styles.appearanceSubcards}><ProfileGlassCard className={styles.gradientCard}>
        <h2>Profile gradient</h2>
        <ProfileGradientPicker key={`${theme.mode}:${theme.start}:${theme.end}`} theme={theme} onChange={onThemeChange} />
      </ProfileGlassCard>
      <ProfileGlassCard className={styles.fontCard}>
        <h2>Theme</h2>
        <div className={styles.themeOptions}>
          <button aria-pressed={theme.mode === "light"} onClick={() => onThemeChange({ ...defaultProfileTheme })}><Sun size={25} aria-hidden="true" /><span>Light</span></button>
          <button aria-pressed={theme.mode === "dark"} aria-disabled="true" title="Dark mode is under development" onClick={() => profileToast.info("Dark mode is under development. It will be available in a future update.")}><Moon size={25} aria-hidden="true" /><span>Dark</span></button>
        </div>
      </ProfileGlassCard></div></ProfileGlassCard></div>
      </div>
    </div>
  </section>;
}





