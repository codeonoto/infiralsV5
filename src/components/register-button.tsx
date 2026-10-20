"use client";
import * as Dialog from "@radix-ui/react-dialog";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { ArrowUpRightIcon, XIcon, LockKeyIcon } from "@phosphor-icons/react";
import { discordUrl } from "@/content/site";
import { useMotionPreference } from "@/lib/motion-preference";
import styles from "./registration-coming-soon.module.css";
import Link from "next/link";
import { accountsEnabled } from "@/lib/accounts";

function RegistrationArt() {
  const root = useRef<HTMLDivElement>(null);
  const motion = useMotionPreference();
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let visible = false;
    const sync = () => { element.dataset.active = String(motion && visible && !document.hidden); };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(element);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", sync); delete element.dataset.active; };
  }, [motion]);
  return <div className={styles.art} ref={root}>
    <div className={styles.typeWall} aria-hidden="true">{[0,1,2,3].map(row => <div className={styles.typeRow} key={row}><div className={styles.typeTrack}>{[0,1].map(copy => <div className={styles.typeRepeat} key={copy}><span>COMING</span><span>SOON</span><span>COMING</span><span>SOON</span></div>)}</div></div>)}</div>
    <Image src="/assets/registration/welcome-teddy.webp" width={667} height={1000} sizes="(max-width:600px) 165px, 350px" alt="Welcoming teddy waving and holding a mint invitation, wearing the embroidered INFIRALS logo." />
  </div>;
}
export function RegisterButton({className = "", iconOnly = false}: {className?: string; iconOnly?: boolean}) {
  if (accountsEnabled()) return <Link href="/auth" className={className} aria-label={iconOnly ? "Register now" : undefined}>{iconOnly ? <span className="closing-arrow-loop"><ArrowUpRightIcon size={27} aria-hidden="true"/><ArrowUpRightIcon size={27} aria-hidden="true"/></span> : "Register now"}</Link>;
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild><button className={className} aria-label={iconOnly ? "Register now" : undefined}>{iconOnly ? <span className="closing-arrow-loop"><ArrowUpRightIcon size={27} aria-hidden="true"/><ArrowUpRightIcon size={27} aria-hidden="true"/></span> : "Register now"}</button></Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={`registration-overlay ${styles.overlay}`} />
        <Dialog.Content className={`registration-dialog ${styles.dialog}`}>
          <Dialog.Close className={styles.close} aria-label="Close registration information"><XIcon size={23} aria-hidden="true" /></Dialog.Close>
          <RegistrationArt />
          <div className={styles.copy}>
            <span className={styles.tag}>INFIRALS / REGISTRATION</span>
            <Dialog.Title className={styles.title}>Coming<br /> soon.</Dialog.Title>
            <Dialog.Description className={styles.description}>Website registration isn’t open yet. You can join the INFIRALS community on Discord while we get it ready.</Dialog.Description>
            <div className={styles.locked}><LockKeyIcon size={18} aria-hidden="true" />Registration opens later</div>
            <a className={styles.community} href={discordUrl} target="_blank" rel="noopener noreferrer">Find us on Discord <ArrowUpRightIcon aria-hidden="true" size={19} /><span className={styles.srOnly}> (opens in a new tab)</span></a>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
