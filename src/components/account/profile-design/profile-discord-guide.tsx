"use client";

import {ArrowRight,Eye,EyeSlash} from "@phosphor-icons/react";
import {DiscordLogoIcon} from "@/components/brand-icons";
import {useProfileRuntime} from "./profile-runtime";
import {profileToast} from "./profile-toast";
import styles from "./profile-owner-panels.module.css";

export function ProfileDiscordGuide({onNavigate}:{onNavigate:()=>void}) {
 const runtime=useProfileRuntime(), discord=runtime?.discord;
 return <div className={styles.accountConnect}>
  <div className={styles.accountConnectCard}><DiscordLogoIcon size={32} aria-hidden="true" /><div><strong>{discord ? discord.username : "One Discord connection for your INFIRALS account"}</strong><p>{discord ? "Discord is already linked for sign-in. Choose whether visitors can see it." : "Link Discord in Sign-in methods. You can then use the same account to sign in and show it on your public profile."}</p></div></div>
  {discord ? <button type="button" className={styles.save} disabled={runtime?.busy} onClick={()=>void runtime?.setDiscordVisible(!discord.visible).catch(error=>profileToast.error(error.message))}>{discord.visible ? "Hide from public profile" : "Show on public profile"}{discord.visible ? <EyeSlash size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}</button> : <ol className={styles.discordSteps}><li>Open Account → Sign-in → Methods.</li><li>Choose Link Discord for sign-in and authorize your account.</li><li>Return to Connections and enable Show on public profile.</li></ol>}
  <button type="button" className={styles.save} onClick={onNavigate}>Go to sign-in methods<ArrowRight size={18} aria-hidden="true" /></button>
  <p>Public visibility is optional. Hiding Discord here keeps your Discord sign-in method connected.</p>
 </div>;
}
