"use client";

import Image from "next/image";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, LazyMotion, MotionConfig, domAnimation, m, useReducedMotion } from "motion/react";
import { ArrowUpRightIcon, BookOpenIcon, BracketsCurlyIcon } from "@phosphor-icons/react";
import { assetPath, studyUrls } from "./study-links";
import styles from "./launch.module.css";

const shelves = [
  {
    id: "cbse",
    tab: "CBSE notes",
    heading: "CBSE chapter notes",
    description: "Revise Class 8 maths and science, or find Class 11 and 12 notes for physics, chemistry, maths and biology.",
    image: "cbse-library.webp",
    caption: "Class 11 notes library",
    Icon: BookOpenIcon,
    links: [
      { label: "Class 8", href: studyUrls.cbse8 },
      { label: "Class 11", href: studyUrls.cbse11 },
      { label: "Class 12", href: studyUrls.cbse12 },
    ],
  },
  {
    id: "programming",
    tab: "Programming",
    heading: "Programming notes",
    description: "Start with short examples in C, C++, Java, JavaScript, Python or SQL. Read a lesson, then run the code yourself.",
    image: "programming-notes.webp",
    caption: "C for Beginners on xSkill",
    Icon: BracketsCurlyIcon,
    links: [
      { label: "Browse programming notes", href: studyUrls.programming },
      { label: "Start learning C", href: studyUrls.cNotes },
    ],
  },
] as const;

const previewEase = [0.22, 1, 0.36, 1] as const;

export function StudyExplorer() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();
  const reduced = useReducedMotion();
  const shelf = shelves[active];
  const panelId = `${baseId}-panel`;

  function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = shelves.length - 1;
    let next: number;
    switch (event.key) {
      case "ArrowLeft": next = index === 0 ? last : index - 1; break;
      case "ArrowRight": next = index === last ? 0 : index + 1; break;
      case "Home": next = 0; break;
      case "End": next = last; break;
      default: return;
    }
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  }

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <div className={styles.shelf} data-shelf={shelf.id}>
          <div role="tablist" aria-label="Study subjects" className={styles.tabs}>
            {shelves.map(({ id, tab, Icon }, index) => (
              <button key={id} type="button" ref={node => { tabs.current[index] = node; }}
                id={`${baseId}-${id}`} role="tab" aria-controls={panelId} aria-selected={index === active}
                tabIndex={index === active ? 0 : -1} onClick={() => setActive(index)} onKeyDown={event => moveTab(event, index)}>
                <Icon size={20} weight="bold" aria-hidden="true" /> {tab}
              </button>
            ))}
          </div>
          <div className={styles.folder} id={panelId} role="tabpanel" aria-labelledby={`${baseId}-${shelf.id}`}>
            <div className={styles.folderCopy}>
              <h3>{shelf.heading}</h3>
              <p>{shelf.description}</p>
              <div className={styles.folderLinks}>
                {shelf.links.map(link => (
                  <a key={link.href} href={link.href}>{link.label} <ArrowUpRightIcon size={15} aria-hidden="true" /></a>
                ))}
              </div>
            </div>
            <figure className={styles.folderFigure}>
              <div className={styles.previewStage} aria-hidden="true">
                <AnimatePresence initial={false}>
                  <m.div key={shelf.id} className={styles.preview}
                    initial={reduced ? false : { opacity: 0, x: 20, rotate: -2 }}
                    animate={{ opacity: 1, x: 0, rotate: 0 }}
                    exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, x: -14, transition: { duration: 0.17 } }}
                    transition={{ duration: reduced ? 0 : 0.42, ease: previewEase }}>
                    <Image src={`${assetPath}/${shelf.image}`} alt="" width={1000} height={550}
                      sizes="(max-width: 800px) 88vw, (max-width: 1400px) 51vw, 680px" />
                  </m.div>
                </AnimatePresence>
              </div>
              <figcaption>{shelf.caption}</figcaption>
            </figure>
          </div>
        </div>
      </MotionConfig>
    </LazyMotion>
  );
}
