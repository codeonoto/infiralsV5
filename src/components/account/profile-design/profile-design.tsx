"use client";

import { ProfileDialogContent, ProfileDialogOverlay } from "./profile-dialog";

import { useRef, useState } from "react";
import { ArrowUp, ArrowDown, ArrowLeft, LockSimple, Globe, ImageSquare } from "@phosphor-icons/react";
import * as Dialog from "@radix-ui/react-dialog";
import pageDesign from "@/components/ui/page-design.module.css";
import styles from "./profile-design.module.css";

const sections = ["about", "status", "favouriteGames", "socials", "gameAccounts"] as const;
type Section = typeof sections[number];
const labels: Record<Section, string> = { about: "About", status: "Current status", favouriteGames: "Favourite games", socials: "Social links", gameAccounts: "Game accounts" };
const states = ["First private profile", "Saved private", "Unsaved changes", "Loading", "Uploading image", "Upload failed", "Crop image", "Field errors", "Saving", "Saved confirmation", "Revision conflict", "Expired session", "Service outage", "Published", "Published / all hidden", "Publish pending", "Publish failed", "Unpublish pending", "Unpublish failed", "Signed-out visitor", "Unavailable profile", "Empty sections", "Long content"];

// Synthetic P1 presentation data only. This component has no service or storage access.
export function ProfileDesign() {
  const [scenario, setScenario] = useState("Unsaved changes");
  const [publishedContext, setPublishedContext] = useState(false);
  const [view, setView] = useState("edit");
  const [theme, setTheme] = useState("cream");
  const [name, setName] = useState("Sample member");
  const [bio, setBio] = useState("A little building, a little gaming. Here for good people and the next co-op session.");
  const [status, setStatus] = useState("Looking for a weekend co-op game.");
  const [games, setGames] = useState("Minecraft, Rocket League");
  const [social, setSocial] = useState("https://www.youtube.com/@sample-member");
  const [gameHandle, setGameHandle] = useState("sample-player");
  const [showCover, setShowCover] = useState(true);
  const [order, setOrder] = useState<Section[]>([...sections]);
  const [visibility, setVisibility] = useState<Record<Section, boolean>>({ about: true, status: true, favouriteGames: true, socials: false, gameAccounts: true });
  const [announcement, setAnnouncement] = useState("");
  const [dialog, setDialog] = useState<"publish" | "unpublish" | "discard" | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const published = ["Published", "Published / all hidden", "Unpublish pending", "Unpublish failed", "Signed-out visitor"].includes(scenario) || (publishedContext && ["Unsaved changes", "Saving", "Saved confirmation", "Revision conflict", "Field errors", "Uploading image", "Upload failed", "Crop image", "Expired session"].includes(scenario));
  const dirty = scenario === "Unsaved changes";
  const empty = ["First private profile", "Empty sections"].includes(scenario);
  const hidden = scenario === "Published / all hidden" || scenario === "First private profile";
  const pending = ["Saving", "Publish pending", "Unpublish pending"].includes(scenario);
  const visitor = view === "visitor" || scenario === "Signed-out visitor" || scenario === "Unavailable profile";
  const displayName = scenario === "Long content" ? "A sample name at the forty character limit".slice(0, 40) : name;
  const visible = order.filter(id => !hidden && visibility[id] && !empty && ({ about: bio, status, favouriteGames: games, socials: social, gameAccounts: gameHandle })[id].trim());
  const notice: Record<string, string> = {
    "Loading": "Loading your saved profile. Editing is unavailable until it arrives.",
    "Uploading image": "Uploading your cropped cover. Your saved image stays in place until upload and Save succeed.",
    "Upload failed": "The image could not be saved. Keep your current image or retry. Other edits are still here.",
    "Field errors": "Check the highlighted fields. Your other edits are still here.",
    "Saving": "Saving changes. Please wait before saving again.",
    "Saved confirmation": "Changes saved. This is a design state; no account data was saved.",
    "Revision conflict": "Your saved profile changed in another tab. Reload the saved version or keep editing. Nothing was overwritten.",
    "Expired session": "Your session expired. Sign in again before saving. Keep this page open to retain your edits.",
    "Service outage": "Your profile could not be loaded. Retry when the service is available. This is not missing onboarding.",
    "Publish pending": "Publishing the saved profile. The sharing link appears only after confirmation.",
    "Publish failed": "Publication failed. Your saved profile remains private. You can retry.",
    "Unpublish pending": "Removing public access. Keep the current publication state until confirmation.",
    "Unpublish failed": "Public access could not be removed. Your profile is still published. Retry unpublishing.",
  };
  function edit() { setScenario("Unsaved changes"); }
  function chooseScenario(value: string) {
    setScenario(value);
    setAnnouncement("");
    if (["Published", "Published / all hidden", "Unpublish pending", "Unpublish failed", "Signed-out visitor"].includes(value)) setPublishedContext(true);
    if (["First private profile", "Saved private", "Publish pending", "Publish failed"].includes(value)) setPublishedContext(false);
    if (value === "First private profile") {
      setName("sample_member"); setBio(""); setStatus(""); setGames(""); setSocial(""); setGameHandle("");
      setOrder([...sections]);
      setVisibility({ about: false, status: false, favouriteGames: false, socials: false, gameAccounts: false });
    }
  }
  function move(id: Section, direction: number) {
    const next = [...order];
    const index = next.indexOf(id);
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setOrder(next);
    edit();
    setAnnouncement(`${labels[id]} moved to position ${target + 1} of 5.`);
  }
  function renderProfile() {
    if (scenario === "Unavailable profile") return <article className={styles.unavailable}><LockSimple size={32} aria-hidden="true" /><h2>Profile unavailable.</h2><p>This profile cannot be viewed.</p><p>Private, unknown and disabled profiles use this same screen.</p></article>;
    if (scenario === "Loading" || scenario === "Service outage") return <article className={styles.unavailable}><h2>{scenario === "Loading" ? "Loading profile…" : "Please try again."}</h2><p>{notice[scenario]}</p></article>;
    return <article className={`${styles.profile} ${theme === "mono" ? styles.mono : ""}`} aria-label="Synthetic visitor profile">
      {showCover && scenario !== "First private profile" && <div className={styles.cover}><span>Sample cover placement</span></div>}
      <div className={styles.profileBody}>
        <div className={styles.avatar} aria-label="Neutral avatar fallback">S</div>
        <span className={styles.eyebrow}>MEMBER PROFILE</span><h2>{scenario === "First private profile" ? "sample_member" : displayName || "sample_member"}</h2><p className={styles.handle}>@sample_member</p>
        {visible.length === 0 && <p className={styles.emptyNote}>No optional sections are visible in this sample.</p>}
        {visible.map(id => <section key={id} className={styles.profileSection}><h3>{labels[id]}</h3>
          {id === "about" && <p>{scenario === "Long content" ? bio.repeat(5).slice(0, 500) : bio}</p>}
          {id === "status" && <p>{status}</p>}
          {id === "favouriteGames" && <div className={styles.chips}>{games.split(",").filter(g => g.trim()).slice(0, 6).map((g, i) => <span key={i}>{g.trim()}</span>)}</div>}
          {id === "socials" && <p className={styles.linkSample}>YouTube · {social}<br /><small>Sample link, inactive in this fixture</small></p>}
          {id === "gameAccounts" && <div className={styles.gameCard}><span>STEAM <small>Self-added</small></span><p>{gameHandle}</p><small>Not verified. No imported activity.</small></div>}
        </section>)}
      </div>
    </article>;
  }
  return <main id="main" data-nav-tone="canvas" className={`${pageDesign.page} ${styles.page}`}>
    <aside className={styles.reviewBar} aria-label="Design review controls"><strong>P1 DESIGN FIXTURE</strong><span>Synthetic content. No upload, save or publication service.</span>
      <label>Review state<select value={scenario} onChange={e => chooseScenario(e.target.value)}>{states.map(s => <option key={s}>{s}</option>)}</select></label>
      <label>Layout<select value={view} onChange={e => setView(e.target.value)}><option value="edit">Owner editor</option><option value="preview">Visitor preview</option><option value="visitor">Visitor page</option></select></label>
    </aside>
    <header className={styles.heading}><span className={styles.eyebrow}>INFIRALS / YOUR SPACE</span><h1>{visitor ? "Member profile." : "Your profile."}</h1><p>{visitor ? "Visitor design with only the sample's visible sections." : published ? "Your profile is published. Saved public changes appear on your profile." : "Your profile is private. Choose what to share before publishing."}</p></header>
    {!visitor && <div className={styles.toolbar}><span className={styles.back}><ArrowLeft aria-hidden="true" /> Back to account <small>(placement)</small></span><span className={styles.badge}>{published ? <Globe aria-hidden="true" /> : <LockSimple aria-hidden="true" />}{published ? "Published" : "Private"}</span><span className={styles.draft}>{dirty ? "Unsaved changes" : "Saved-content state"}</span></div>}
    {notice[scenario] && <div className={styles.notice} role="status"><p>{notice[scenario]}</p>{scenario === "Field errors" && <ul><li><a href="#profile-name">Check display name</a></li><li><a href="#profile-social">Check YouTube profile URL</a></li></ul>}{["Revision conflict", "Service outage", "Upload failed", "Publish failed", "Unpublish failed"].includes(scenario) && <div className={styles.buttonRow}>{scenario === "Revision conflict" ? <><button onClick={() => setScenario("Saved private")}>Reload saved version (sample)</button><button onClick={edit}>Keep editing</button></> : <button onClick={() => setAnnouncement("Retry placement reviewed. No service request was made.")}>Retry (sample)</button>}</div>}</div>}
    <div className={styles.tabs} aria-label="Workspace views"><button aria-pressed={view === "edit"} onClick={() => setView("edit")}>Edit</button><button aria-pressed={view === "preview"} onClick={() => setView("preview")}>Preview</button></div>
    <div className={`${styles.workspace} ${visitor ? styles.visitor : ""}`} data-view={view}>
      {!visitor && <div className={styles.editor}>
        <fieldset disabled={scenario === "Loading" || scenario === "Service outage"}>
          <section className={styles.editorSection}><span className={styles.step}>01 / IDENTITY</span><h2>Make it yours.</h2><p>Your name and avatar are visible when published. Your username stays the same.</p>
            <div className={styles.mediaRow}><div className={styles.avatar}>S</div><div><strong>Avatar & cover</strong><p>JPEG, PNG or WebP · static · up to 2 MiB</p><div className={styles.buttonRow}><button onClick={() => setScenario("Crop image")}><ImageSquare aria-hidden="true" /> Choose image (sample)</button><button onClick={() => { setShowCover(false); edit(); }}>Remove cover</button></div></div></div>
            {scenario === "Uploading image" && <div className={styles.upload} role="status">Uploading… <button onClick={() => setScenario("Upload failed")}>Cancel upload (sample)</button></div>}
            {scenario === "Crop image" && <div className={styles.crop}><div className={styles.cropFrame}>Cover crop · 1600:600</div><label>Zoom<input type="range" min="1" max="3" step="0.1" defaultValue="1" /></label><label>Horizontal position<input type="range" min="0" max="100" defaultValue="50" /></label><label>Vertical position<input type="range" min="0" max="100" defaultValue="50" /></label><div className={styles.buttonRow}><button onClick={() => setScenario("Uploading image")}>Confirm crop (sample)</button><button onClick={edit}>Cancel crop</button></div><p>Crop controls are placement samples; no file is selected or processed.</p></div>}
            <label htmlFor="profile-name">Display name <small>{Array.from(empty ? "sample_member" : name).length}/40</small></label><input id="profile-name" value={empty ? "sample_member" : name} aria-invalid={scenario === "Field errors"} aria-describedby="name-help" onChange={e => { setName(Array.from(e.target.value).slice(0, 40).join("")); edit(); }} /><p id="name-help" className={styles.hint}>{scenario === "Field errors" ? "Enter a display name between 1 and 40 characters." : "1–40 characters. Plain text."}</p><div className={styles.readonly}><span>Username</span><strong>@sample_member</strong><small>Cannot be changed in this release.</small></div>
          </section>
          <section className={styles.editorSection}><span className={styles.step}>02 / ABOUT</span><h2>A little about you.</h2><label htmlFor="profile-bio">Bio <small>{Array.from(empty ? "" : bio).length}/500</small></label><textarea id="profile-bio" value={empty ? "" : bio} rows={4} onChange={e => { setBio(Array.from(e.target.value).slice(0, 500).join("")); edit(); }} /><label htmlFor="profile-status">Short message <small>{Array.from(empty ? "" : status).length}/120</small></label><input id="profile-status" value={empty ? "" : status} onChange={e => { setStatus(Array.from(e.target.value).slice(0, 120).join("")); edit(); }} /><p className={styles.hint}>A message you write. This does not show online presence.</p></section>
          <section className={styles.editorSection}><span className={styles.step}>03 / GAMES</span><h2>What you play.</h2><label htmlFor="profile-games">Favourite games</label><input id="profile-games" value={empty ? "" : games} onChange={e => { setGames(e.target.value); edit(); }} /><p className={styles.hint}>Up to 6 unique games, 60 characters each. Comma-separated sample control.</p><label htmlFor="profile-steam">Steam handle <small>Self-added</small></label><input id="profile-steam" value={empty ? "" : gameHandle} onChange={e => { setGameHandle(Array.from(e.target.value).slice(0, 80).join("")); edit(); }} /><p className={styles.hint}>One card each for Steam, Riot, Xbox and Epic. No verification or imported achievements.</p></section>
          <section className={styles.editorSection}><span className={styles.step}>04 / SOCIALS</span><h2>Find you elsewhere.</h2><label htmlFor="profile-social">YouTube profile URL</label><input id="profile-social" value={empty ? "" : social} aria-invalid={scenario === "Field errors"} aria-describedby="social-help" onChange={e => { setSocial(e.target.value); edit(); }} /><p id="social-help" className={styles.hint}>{scenario === "Field errors" ? "Use a supported HTTPS YouTube profile URL." : "Up to 6 links. YouTube, Instagram, X, Twitch, GitHub and Discord."}</p><button onClick={() => { setSocial(""); edit(); }}>Remove link</button></section>
          <section className={styles.editorSection}><span className={styles.step}>05 / APPEARANCE</span><h2>Your visitor view.</h2><label htmlFor="profile-theme">Theme</label><select id="profile-theme" value={theme} onChange={e => { setTheme(e.target.value); edit(); }}><option value="cream">Cream</option><option value="mono">Mono</option></select><label className={styles.checkbox}><input type="checkbox" checked={showCover} onChange={e => { setShowCover(e.target.checked); edit(); }} /> Show cover when published</label><p className={styles.hint}>Empty sections disappear. Only me sections stay out of the visitor view.</p>
            <ol className={styles.order}>{order.map((id, index) => <li key={id}><span>{labels[id]}</span><label><span className={styles.srOnly}>{labels[id]} audience</span><select value={!hidden && visibility[id] ? "public" : "private"} onChange={e => { setVisibility({ ...visibility, [id]: e.target.value === "public" }); edit(); }}><option value="private">Only me</option><option value="public">Public</option></select></label><button aria-label={`Move ${labels[id]} up`} disabled={index === 0} onClick={() => move(id, -1)}><ArrowUp aria-hidden="true" /></button><button aria-label={`Move ${labels[id]} down`} disabled={index === 4} onClick={() => move(id, 1)}><ArrowDown aria-hidden="true" /></button></li>)}</ol>
          </section>
          <section className={styles.editorSection}><span className={styles.step}>06 / PUBLICATION</span><h2>{published ? "You are visible." : "Private comes first."}</h2><p>{published ? "Successful saves update your visible content. Unpublish to remove access on future requests." : "Publishing shares your name, attached avatar, shown cover and sections you set to Public. Only me sections stay private."}</p><p className={styles.hint}>Copies and screenshots visitors already made cannot be recalled.</p>{published && <div className={styles.linkSample}>Sample public-link placement: /u/sample_member<br /><small>Inactive fixture URL. No real profile is published.</small></div>}</section>
        </fieldset>
      </div>}
      <aside className={styles.preview}><div className={styles.previewTitle}><strong>{visitor ? "Visitor page" : "Visitor preview"}</strong><span>{dirty ? "Unsaved sample" : "Saved sample"}</span></div>{renderProfile()}<p className={styles.previewNote}>Synthetic P1 content. Preview interactions are local. Future preview, publication and public pages must use the server projection.</p></aside>
    </div>
    {!visitor && <div className={styles.actions}><p>{dirty ? "Save changes before publishing." : published ? "Saved public changes appear on your profile." : "Save privately, then review what to publish."}</p><div className={styles.buttonRow}><button onClick={() => { triggerRef.current = document.activeElement as HTMLButtonElement; setDialog("discard"); }}>Cancel</button><button onClick={() => setView(view === "preview" ? "edit" : "preview")}>{view === "preview" ? "Back to editing" : "Preview as visitor"}</button><button className={styles.primary} disabled={pending || scenario === "Loading" || scenario === "Service outage"} onClick={() => setScenario("Saved confirmation")}>Save changes (sample)</button><button disabled={dirty || pending || scenario === "First private profile"} onClick={() => { triggerRef.current = document.activeElement as HTMLButtonElement; setDialog(published ? "unpublish" : "publish"); }}>{published ? "Unpublish" : "Publish profile"}</button></div></div>}
    {!visitor && <div className={styles.mobileActions}><span>{dirty ? "Unsaved sample" : published ? "Published sample" : "Private sample"}</span><button className={styles.primary} disabled={pending || scenario === "Loading" || scenario === "Service outage"} onClick={() => setScenario("Saved confirmation")}>Save (sample)</button></div>}
    <p className={styles.srOnly} aria-live="polite">{announcement}</p>
    <Dialog.Root open={dialog !== null} onOpenChange={open => { if (!open) setDialog(null); }}><Dialog.Portal><ProfileDialogOverlay className={styles.overlay} /><ProfileDialogContent className={`${styles.dialog} ${pageDesign.page}`} onCloseAutoFocus={e => { e.preventDefault(); triggerRef.current?.focus(); }}><Dialog.Title>{dialog === "publish" ? "Review before publishing." : dialog === "unpublish" ? "Remove public access?" : "Discard unsaved changes?"}</Dialog.Title><Dialog.Description>{dialog === "publish" ? `Saved name, avatar fallback${showCover ? ", shown cover" : ""} and these sections will be visible: ${visible.map(id => labels[id]).join(", ") || "no optional sections"}. Only me sections remain private.` : dialog === "unpublish" ? "Future profile and media requests will be unavailable. Your saved content stays in your account. Existing copies cannot be recalled." : "Your unsaved sample edits will be reset. Stay to continue editing."}</Dialog.Description><p className={styles.hint}>Design confirmation only. This does not change any account.</p><div className={styles.buttonRow}><Dialog.Close asChild><button>{dialog === "discard" ? "Stay" : "Back"}</button></Dialog.Close><button className={styles.primary} onClick={() => { if (dialog === "discard") { setName("Sample member"); setBio("A little building, a little gaming. Here for good people and the next co-op session."); setStatus("Looking for a weekend co-op game."); setGames("Minecraft, Rocket League"); setSocial("https://www.youtube.com/@sample-member"); setGameHandle("sample-player"); setTheme("cream"); setShowCover(true); setOrder([...sections]); setVisibility({ about: true, status: true, favouriteGames: true, socials: false, gameAccounts: true }); } setPublishedContext(dialog === "publish"); setScenario(dialog === "publish" ? "Published" : "Saved private"); setDialog(null); }}>{dialog === "publish" ? "Show published sample" : dialog === "unpublish" ? "Show private sample" : "Discard sample edits"}</button></div></ProfileDialogContent></Dialog.Portal></Dialog.Root>
  </main>;
}
