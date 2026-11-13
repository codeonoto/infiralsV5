/* eslint-disable @next/next/no-img-element -- Article media includes data URLs, /article-media uploads and local assets whose dimensions are not route-static. */
"use client";

// Public block renderer for Article Room sections. It is a client module so the
// admin editor preview and the public article page share exactly one implementation;
// Next.js still server-renders this tree, so every text, image and caption is in the
// initial HTML for crawlability and first paint.
import {
  Children,
  Fragment,
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  ArrowsHorizontalIcon,
  ArrowsOutIcon,
  CaretDownIcon,
  CheckIcon,
  InfoIcon,
  LightbulbIcon,
  LockSimpleIcon,
  NotePencilIcon,
  PauseIcon,
  PlayIcon,
  QuotesIcon,
  ThumbsUpIcon,
  TimerIcon,
  TrendUpIcon,
  WarningIcon,
  XIcon,
} from "@phosphor-icons/react";
import { ArticleVideo } from "./article-video";
import { CodeBlock } from "./code-block";
import { RelatedArticleCard } from "./related-article-rail";
import { notify } from "@/components/ui/site-toaster";
import { articleInlineParts } from "@/lib/content/inline-code.mjs";
import {resourceLogoStyle} from "@/lib/admin/article-editor-model";
import type {
  ArticleKind,
  CalloutTone,
  EditorBlock,
  EditorImage,
  EditorSection,
  EditorSource,
} from "@/lib/admin/article-editor-model";
import inlineCode from "./article-text.module.css";
import contentStyles from "./content.module.css";
import s from "./article-blocks.module.css";

export type RelatedCard = {
  id: string;
  path: string;
  title: string;
  summary: string;
  topic?: string;
  kind?: string;
  label?: string;
  accent?: string;
  hero?: { src: string; alt: string; caption?: string; credit?: string; width?: number; height?: number } | null;
};

export type ArticleBlockContext = {
  sources: EditorSource[];
  related: RelatedCard[];
  kind: ArticleKind;
};

type ImageBlock = Extract<EditorBlock, { type: "image" }>;
type GalleryBlock = Extract<EditorBlock, { type: "gallery" }>;
type SlideshowBlock = Extract<EditorBlock, { type: "slideshow" }>;
type QuoteBlock = Extract<EditorBlock, { type: "quote" }>;
type CalloutBlock = Extract<EditorBlock, { type: "callout" }>;
type TableBlock = Extract<EditorBlock, { type: "table" }>;
type VideoBlock = Extract<EditorBlock, { type: "video" }>;
type CodeBlockType = Extract<EditorBlock, { type: "code" }>;
type StatsBlock = Extract<EditorBlock, { type: "stats" }>;
type TimelineBlock = Extract<EditorBlock, { type: "timeline" }>;
type CtaBlock = Extract<EditorBlock, { type: "cta" }>;
type TeamsBlockType = Extract<EditorBlock, { type: "teams" }>;
type ResourcesBlockType = Extract<EditorBlock, { type: "resources" }>;
type RelatedBlockType = Extract<EditorBlock, { type: "related" }>;
type SourceBlockType = Extract<EditorBlock, { type: "source" }>;
type FaqBlock = Extract<EditorBlock, { type: "faq" }>;
type CompareBlock = Extract<EditorBlock, { type: "compare" }>;
type ChecklistBlockType = Extract<EditorBlock, { type: "checklist" }>;
type FactsBlock = Extract<EditorBlock, { type: "facts" }>;
type CountdownBlock = Extract<EditorBlock, { type: "countdown" }>;
type HotspotsBlock = Extract<EditorBlock, { type: "hotspots" }>;
type PollBlock = Extract<EditorBlock, { type: "poll" }>;

/* ------------------------------------------------------------------ *
 * URLs, media and click targets                                       *
 * ------------------------------------------------------------------ */

const externalUrl = /^https?:\/\//i;
const imageSource = /^(?:https?:\/\/|data:image\/|\/|\.\/|\.\.\/)/i;

/** Reader-facing link target: internal links stay in the tab, external links open safely. */
function safeHref(href?: string | null) {
  const value = (href ?? "").trim();
  if (!value) return "";
  if (value.startsWith("/") || value.startsWith("#") || value.startsWith("?") || value.startsWith("./") || value.startsWith("../")) return value;
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return /^(?:https?:\/\/|mailto:|tel:)/i.test(value) ? value : "";
  return value;
}
function linkAttributes(href: string) {
  return externalUrl.test(href) ? { href, target: "_blank" as const, rel: "noopener noreferrer" } : { href };
}
/** Only render image sources the browser can actually load; keeps bad draft data out of the DOM. */
function safeImageSource(src?: string | null) {
  const value = (src ?? "").trim();
  return value && imageSource.test(value) ? value : "";
}
function hostLabel(href: string) {
  try { return new URL(href).hostname.replace(/^www\./, ""); } catch { return "Source"; }
}
function initials(name: string) {
  const value = name.trim().split(/\s+/).map(part => part[0] ?? "").join("");
  return (value || name).slice(0, 2).toUpperCase();
}
function textParagraphs(value: string) {
  return value.split(/\n{2,}/).map(part => part.trim()).filter(Boolean);
}

/* ------------------------------------------------------------------ *
 * Inline formatting shared with ArticleText / TeamText                *
 * ------------------------------------------------------------------ */

// src/content/editorial/team-logos.ts is server-only (it resolves guarded
// artwork), so a client renderer cannot import TeamText. Mirror only the
// reader-facing team aliases here; names always stay in sync with that list.
const teamAliases = [
  "SOUL", "Team SouL", "iQOO SOUL",
  "Gladiators Esports", "Gladiators", "GDR",
  "iQOO 8BIT", "8BIT",
  "K9 Esports", "K9",
  "Blitz Epigrotive Gaming", "BLEG",
  "Outrage Esports", "OR",
  "Version1 \u00d7 Blue Army", "V1BA",
  "WELT Esports", "WELT",
  "Meta Ninza", "NINZ",
  "Team Apex Gaming", "TAG",
  "iQOO Revenant Xspark", "RNTX",
  "MYTH Official", "MYTH",
  "Wyld Fangs", "WF",
  "Nebula Esports", "NBE",
  "Godlike Esports", "GODL",
  "Genesis Esports", "GENS",
].sort((a, b) => b.length - a.length);
const teamAliasSet = new Set(teamAliases);
const teamAliasPattern = new RegExp(`(\\b(?:${teamAliases.map(alias => alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b)`, "g");

function TeamNames({ text }: { text: string }) {
  return <>
    {text.split(teamAliasPattern).map((part, index) =>
      teamAliasSet.has(part) ? <strong className={contentStyles.teamName} key={index} title={part}>{part}</strong> : part)}
  </>;
}

function InlineText({ text, teams }: { text: string; teams: boolean }) {
  return <>
    {articleInlineParts(text).map((part: { text: string; code: boolean }, index: number) => part.code
      ? <code className={inlineCode.inline} key={index}>{part.text}</code>
      : <CitationText key={index} text={part.text} teams={teams} />)}
  </>;
}

/** A citation opens a compact source preview instead of jumping to the page bottom. */
function CitationLink({ n }: { n: number }) {
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState<{ title: string; url: string; publisher: string } | null>(null);
  const [position, setPosition] = useState<{ top: number; left: number; width: number } | null>(null);
  const wrap = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => { if (!wrap.current?.contains(event.target as Node)) setOpen(false); };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", key); };
  }, [open]);
  function openSource(event: ReactMouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    const target = document.getElementById(`source-${n}`);
    const anchor = target?.querySelector("a");
    const title = anchor?.textContent?.trim() || `Source ${n}`;
    const url = anchor?.getAttribute("href") || "";
    const publisher = target?.querySelector("span:last-child")?.textContent?.replace(/[()]/g, "").trim() || "";
    const rect = event.currentTarget.getBoundingClientRect();
    const width = Math.min(320, window.innerWidth - 32);
    const left = Math.min(Math.max(16, rect.left - 12), window.innerWidth - width - 16);
    const below = rect.bottom + 12;
    setPosition({ top: below + 200 > window.innerHeight ? Math.max(16, rect.top - 208) : below, left, width });
    setSource({ title, url, publisher });
    setOpen(true);
  }
  return <span className={`${s.citation} ${s.citationWrap}`} ref={wrap}>
    <a href={`#source-${n}`} onClick={openSource} aria-label={`Source ${n}: open source preview`} aria-expanded={open} aria-haspopup="dialog">{n}</a>
    {open && position ? <span className={s.citationPopover} style={{ top: position.top, left: position.left, width: position.width }} role="dialog" aria-label={`Source ${n}`}>
      <span className={s.citationPopoverLabel}>Source {n}</span>
      <strong>{source?.title ?? `Source ${n}`}</strong>
      {source?.publisher ? <span className={s.citationPopoverPublisher}>{source.publisher}</span> : null}
      <span className={s.citationPopoverActions}>
        {source?.url ? <a className={s.citationPopoverPrimary} {...linkAttributes(safeHref(source.url))}>Open source<ArrowUpRightIcon size={12} aria-hidden="true" /></a> : null}
        <a className={s.citationPopoverSecondary} href="#sources" onClick={() => setOpen(false)}>All sources</a>
      </span>
      <button type="button" className={s.citationPopoverClose} aria-label="Close source preview" onClick={() => setOpen(false)}><XIcon size={12} aria-hidden="true" /></button>
    </span> : null}
  </span>;
}

/** `[^1]` markers become superscript links with an inline source preview. */
function CitationText({ text, teams }: { text: string; teams: boolean }) {
  return <>
    {text.split(/(\[\^\d{1,3}\])/g).map((part, index) => {
      const match = /^\[\^(\d{1,3})\]$/.exec(part);
      if (match) return <CitationLink key={index} n={Number(match[1])} />;
      return teams ? <TeamNames key={index} text={part} /> : <Fragment key={index}>{part}</Fragment>;
    })}
  </>;
}

// Text nodes nested inside these inline elements still receive inline-code and
// team-name formatting; block elements render their own children instead.
const inlineContainers = new Set(["a", "strong", "em", "del", "span", "sup", "sub", "u", "mark", "b", "i", "q", "s", "small"]);

function FormattedChildren({ children, teams }: { children: ReactNode; teams: boolean }) {
  return <>
    {Children.map(children, (child, index) => {
      if (typeof child === "string") return <InlineText key={`t-${index}`} text={child} teams={teams} />;
      if (typeof child === "number") return String(child);
      if (isValidElement<{ children?: ReactNode }>(child) && typeof child.type === "string" && inlineContainers.has(child.type)) {
        return cloneElement(child, undefined, <FormattedChildren teams={teams}>{child.props.children}</FormattedChildren>);
      }
      return child;
    })}
  </>;
}

function markdownComponents(teams: boolean): Components {
  const format = (children: ReactNode) => <FormattedChildren teams={teams}>{children}</FormattedChildren>;
  return {
    p: ({ children }) => <p>{format(children)}</p>,
    a: ({ href, children, title }) => {
      const safe = safeHref(href);
      return safe ? <a {...linkAttributes(safe)} title={title}>{children}</a> : <span>{children}</span>;
    },
    // Fenced code keeps its language class; inline code reuses the approved article chip.
    code: ({ className, children }) => className?.includes("language-")
      ? <code className={className}>{children}</code>
      : <code className={inlineCode.inline}>{children}</code>,
    pre: ({ children }) => <pre className={s.markdownPre}>{children}</pre>,
    img: ({ src, alt, title }) => {
      const safe = typeof src === "string" ? safeImageSource(src) : "";
      return safe ? <img className={s.markdownImage} src={safe} alt={alt ?? ""} title={title} loading="lazy" decoding="async" /> : null;
    },
    blockquote: ({ children }) => <blockquote className={s.markdownQuote}>{children}</blockquote>,
    table: ({ children }) => <div className={s.markdownTableScroll}><table className={s.markdownTable}>{children}</table></div>,
    // Sections own the h2/h3 levels; markdown headings never introduce a second h1.
    h1: ({ children }) => <h2 className={s.markdownHeading}>{format(children)}</h2>,
    h2: ({ children }) => <h2 className={s.markdownHeading}>{format(children)}</h2>,
    h3: ({ children }) => <h3 className={s.markdownHeading}>{format(children)}</h3>,
    h4: ({ children }) => <h4 className={s.markdownHeading}>{format(children)}</h4>,
    h5: ({ children }) => <h5 className={s.markdownHeading}>{format(children)}</h5>,
    h6: ({ children }) => <h6 className={s.markdownHeading}>{format(children)}</h6>,
    li: ({ children }) => <li>{format(children)}</li>,
    td: ({ children }) => <td>{format(children)}</td>,
    th: ({ children }) => <th>{format(children)}</th>,
    hr: () => <hr className={s.rule} />,
  };
}

function TextContent({ text, teams }: { text: string; teams: boolean }) {
  if (!text.trim()) return null;
  return <Markdown remarkPlugins={[remarkGfm]} skipHtml components={markdownComponents(teams)}>{text}</Markdown>;
}

/* ------------------------------------------------------------------ *
 * Images                                                              *
 * ------------------------------------------------------------------ */

function EditorImagePicture({ image, priority = false, style }: { image: EditorImage; priority?: boolean; style?: CSSProperties }) {
  const src = safeImageSource(image.src);
  if (!src) return null;
  const mobile = safeImageSource(image.mobileSrc);
  return <picture>
    {mobile ? <source media="(max-width:600px)" srcSet={mobile} /> : null}
    <img
      src={src}
      alt={image.alt ?? ""}
      width={image.width && image.width > 0 ? image.width : undefined}
      height={image.height && image.height > 0 ? image.height : undefined}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      style={style}
    />
  </picture>;
}

function ImageCaption({ image }: { image: EditorImage }) {
  const caption = image.caption?.trim();
  const credit = image.credit?.trim();
  if (!caption && !credit) return null;
  return <figcaption className={s.imageCaption}>
    {caption ? <span className={s.imageCaptionText}>{caption}</span> : null}
    {credit ? <span className={s.imageCredit}>{credit}</span> : null}
  </figcaption>;
}

function ImageContent({ block }: { block: ImageBlock }) {
  if (!block.image || !safeImageSource(block.image.src)) return null;
  const width = Math.max(25, Math.min(100, block.width ?? 100));
  const presentation = block.presentation ?? "standard";
  const framing = presentation === "standard" ? block.framing : undefined;
  return <figure className={s.imageBlock} data-block="image" data-placement={block.placement} data-width={width < 100 ? "partial" : "full"} data-presentation={presentation} style={{ width: `${width}%` }}>
    <EditorImagePicture
      image={block.image}
      style={framing ? {
        objectFit: "cover",
        objectPosition: `${framing.x}% ${framing.y}%`,
        aspectRatio: block.image.width && block.image.height && block.image.width > 0 && block.image.height > 0 ? `${block.image.width} / ${block.image.height}` : undefined,
        transform: `scale(${framing.zoom})`,
      } : undefined}
    />
    <ImageCaption image={block.image} />
  </figure>;
}

/* ------------------------------------------------------------------ *
 * Gallery with a Radix Dialog lightbox                                *
 * ------------------------------------------------------------------ */

function GalleryContent({ block }: { block: GalleryBlock }) {
  const images = block.images.filter(image => safeImageSource(image.src));
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const captionId = useId();
  if (!images.length) return null;
  const active = openIndex === null ? undefined : images[openIndex];
  const move = (direction: number) => setOpenIndex(current => current === null ? current : (current + direction + images.length) % images.length);
  return <div className={s.galleryBlock} data-block="gallery" data-layout={block.layout}>
    <div className={s.galleryGrid} role="list" aria-label={block.layout === "strip" ? "Image gallery, horizontally scrollable" : "Image gallery"}>
      {images.map((image, index) => <figure className={s.galleryItem} role="listitem" key={`${image.src}-${index}`}>
        <button type="button" className={s.galleryButton} onClick={() => setOpenIndex(index)} aria-label={`Enlarge image ${index + 1} of ${images.length}${image.alt ? `: ${image.alt}` : ""}`}>
          <EditorImagePicture image={image} />
          <span className={s.galleryOverlay} aria-hidden="true" />
          <span className={s.galleryZoom} aria-hidden="true"><ArrowsOutIcon size={17} /></span>
        </button>
        <ImageCaption image={image} />
      </figure>)}
    </div>
    <Dialog.Root open={openIndex !== null} onOpenChange={value => { if (!value) setOpenIndex(null); }}>
      <Dialog.Portal>
        <Dialog.Overlay className={s.lightboxOverlay} />
        <Dialog.Content
          className={s.lightbox}
          aria-describedby={captionId}
          onKeyDown={event => {
            if (event.key === "ArrowRight") { event.preventDefault(); move(1); }
            else if (event.key === "ArrowLeft") { event.preventDefault(); move(-1); }
          }}
        >
          <div className={s.lightboxBar}>
            <div className={s.lightboxHeading}>
              <span className={s.lightboxEyebrow}>Gallery</span>
              <Dialog.Title className={s.lightboxTitle}>{active?.alt || `Image ${(openIndex ?? 0) + 1} of ${images.length}`}</Dialog.Title>
            </div>
            {images.length > 1 ? <span className={s.lightboxCounter}>{(openIndex ?? 0) + 1} / {images.length}</span> : null}
            <Dialog.Close className={s.lightboxClose} aria-label="Close enlarged image"><XIcon size={21} aria-hidden="true" /></Dialog.Close>
          </div>
          {active ? <div className={s.lightboxFigure}><EditorImagePicture image={active} priority /></div> : null}
          <div className={s.lightboxFooter}>
            <div className={s.lightboxMeta}>
              <div className={s.lightboxCopy}>
                <Dialog.Description id={captionId} className={s.lightboxCaption}>
                  {active?.caption || `Image ${(openIndex ?? 0) + 1} of ${images.length}`}
                </Dialog.Description>
                {active?.credit ? <span className={s.lightboxCredit}>{active.credit}</span> : null}
              </div>
              {images.length > 1 ? <div className={s.lightboxNav}>
                <button type="button" onClick={() => move(-1)} aria-label="Previous image"><ArrowLeftIcon size={18} aria-hidden="true" /></button>
                <button type="button" onClick={() => move(1)} aria-label="Next image"><ArrowRightIcon size={18} aria-hidden="true" /></button>
              </div> : null}
            </div>
            {images.length > 1 ? <div className={s.lightboxThumbs} aria-label="Gallery thumbnails">
              {images.map((image, index) => <button
                type="button"
                key={`${image.src}-${index}`}
                data-current={index === (openIndex ?? 0)}
                aria-label={`Show image ${index + 1} of ${images.length}`}
                aria-pressed={index === (openIndex ?? 0)}
                onClick={() => setOpenIndex(index)}
              >
                <EditorImagePicture image={image} />
              </button>)}
            </div> : null}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </div>;
}

/* ------------------------------------------------------------------ *
 * Slideshow                                                           *
 * Owner decision: autoplay is on, with no reduced-motion gate. It     *
 * still pauses on hover, focus, offscreen and hidden tabs, and every  *
 * slide is in the server HTML with inactive slides aria-hidden.       *
 * ------------------------------------------------------------------ */

function SlideshowContent({ block }: { block: SlideshowBlock }) {
  const images = block.images.filter(image => safeImageSource(image.src));
  const count = images.length;
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(!block.autoplay);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [offscreen, setOffscreen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const touchStart = useRef<number | null>(null);
  const interval = Number.isFinite(block.interval) ? Math.max(2000, Math.min(15000, block.interval)) : 5000;

  useEffect(() => {
    const node = root.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(entries => {
      const entry = entries[0];
      if (entry) setOffscreen(!entry.isIntersecting);
    }, { threshold: 0.15 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const update = () => setHidden(document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  const playing = count > 1 && !userPaused && !hovered && !focused && !offscreen && !hidden;
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setIndex(current => (current + 1) % count), interval);
    return () => window.clearInterval(timer);
  }, [playing, interval, count]);

  if (!count) return null;
  // Derive the visible slide so an image removed from the block never leaves a gap.
  const activeIndex = Math.min(index, count - 1);
  const first = images[0];
  const ratio = first.width && first.height && first.width > 0 && first.height > 0
    ? Math.max(1.1, Math.min(2.4, first.width / first.height))
    : 16 / 9;
  const move = (direction: number) => setIndex(current => (Math.min(current, count - 1) + direction + count) % count);
  return <div
    className={s.slideshow}
    data-block="slideshow"
    data-playing={playing ? "true" : "false"}
    ref={root}
    role="region"
    aria-roledescription="carousel"
    aria-label="Image slideshow"
    tabIndex={0}
    onKeyDown={event => {
      if (event.key === "ArrowRight") { event.preventDefault(); move(1); }
      else if (event.key === "ArrowLeft") { event.preventDefault(); move(-1); }
    }}
    onMouseEnter={() => setHovered(true)}
    onMouseLeave={() => setHovered(false)}
    onFocusCapture={() => setFocused(true)}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false); }}
    onTouchStart={event => { touchStart.current = event.touches[0]?.clientX ?? null; }}
    onTouchEnd={event => {
      const start = touchStart.current;
      touchStart.current = null;
      const end = event.changedTouches[0]?.clientX;
      if (start === null || end === undefined) return;
      if (Math.abs(end - start) > 44) move(end < start ? 1 : -1);
    }}
  >
    <div className={s.slideStage} style={{ aspectRatio: String(ratio) }}>
      <div className={s.slideStack} aria-live={playing ? "off" : "polite"}>
        {images.map((image, slideIndex) => <figure
          key={`${image.src}-${slideIndex}`}
          className={s.slide}
          data-active={slideIndex === activeIndex ? "true" : "false"}
          role="group"
          aria-roledescription="slide"
          aria-label={`${slideIndex + 1} of ${count}`}
          aria-hidden={slideIndex !== activeIndex ? true : undefined}
        >
          <EditorImagePicture image={image} priority={slideIndex === 0} />
          {block.showCaptions && (image.caption?.trim() || image.credit?.trim()) ? <figcaption className={s.slideCaption}>
            {image.caption?.trim() ? <span className={s.slideCaptionText}>{image.caption}</span> : null}
            {image.credit?.trim() ? <span className={s.slideCredit}>{image.credit}</span> : null}
          </figcaption> : null}
        </figure>)}
      </div>
      <span className={s.slideScrim} aria-hidden="true" />
      <span className={s.slideCounter} aria-hidden="true">{activeIndex + 1}<span> / {count}</span></span>
      {count > 1 ? <div className={s.slideControls}>
        <button type="button" className={s.glassButton} onClick={() => move(-1)} aria-label="Previous slide"><ArrowLeftIcon size={19} aria-hidden="true" /></button>
        <button type="button" className={s.glassButton} onClick={() => move(1)} aria-label="Next slide"><ArrowRightIcon size={19} aria-hidden="true" /></button>
      </div> : null}
      <div className={s.slideProgress} aria-hidden="true"><span key={activeIndex} className={s.slideProgressFill} style={{ animationDuration: `${interval}ms`, animationPlayState: playing ? "running" : "paused" }} /></div>
    </div>
    <div className={s.slideshowBar}>
      <div className={s.dots} role="group" aria-label="Choose a slide">
        {images.map((image, dotIndex) => <button
          key={`${image.src}-dot-${dotIndex}`}
          type="button"
          className={s.dot}
          data-active={dotIndex === activeIndex ? "true" : "false"}
          aria-label={`Go to slide ${dotIndex + 1}`}
          aria-current={dotIndex === activeIndex ? "true" : undefined}
          onClick={() => setIndex(dotIndex)}
        />)}
      </div>
      <button type="button" className={s.pauseButton} onClick={() => setUserPaused(value => !value)} aria-label={userPaused ? "Play slideshow" : "Pause slideshow"} aria-pressed={!userPaused}>
        {userPaused ? <PlayIcon size={15} aria-hidden="true" /> : <PauseIcon size={15} aria-hidden="true" />}
        <span aria-hidden="true">{userPaused ? "Play" : "Pause"}</span>
      </button>
    </div>
  </div>;
}

/* ------------------------------------------------------------------ *
 * Editorial blocks                                                    *
 * ------------------------------------------------------------------ */

function QuoteContent({ block, teams }: { block: QuoteBlock; teams: boolean }) {
  if (!block.text.trim()) return null;
  const source = safeHref(block.sourceUrl);
  const attribution = block.attribution.trim();
  const role = block.role.trim();
  return <figure className={s.quote} data-block="quote">
    <QuotesIcon className={s.quoteGlyph} size={40} weight="fill" aria-hidden="true" />
    <blockquote>
      <p><InlineText text={block.text} teams={teams} /></p>
    </blockquote>
    {attribution || role || source ? <figcaption className={s.quoteMeta}>
      {attribution ? <span className={s.quoteAuthor}>
        <span className={s.quoteAvatar} aria-hidden="true">{initials(attribution)}</span>
        <span className={s.quoteIdentity}>
          <cite className={s.quoteAttribution}>{attribution}</cite>
          {role ? <span className={s.quoteRole}>{role}</span> : null}
        </span>
      </span> : null}
      {source ? <a className={s.quoteSource} {...linkAttributes(source)}>
        <span>{externalUrl.test(source) ? hostLabel(source) : "Source"}</span>
        <ArrowUpRightIcon size={14} aria-hidden="true" />
      </a> : null}
    </figcaption> : null}
  </figure>;
}

const calloutTones: Record<CalloutTone, { label: string; Icon: typeof InfoIcon }> = {
  info: { label: "Info", Icon: InfoIcon },
  tip: { label: "Tip", Icon: LightbulbIcon },
  warning: { label: "Warning", Icon: WarningIcon },
  prediction: { label: "Prediction", Icon: TrendUpIcon },
  note: { label: "Note", Icon: NotePencilIcon },
};

function CalloutContent({ block, teams }: { block: CalloutBlock; teams: boolean }) {
  const title = block.title.trim();
  const text = block.text.trim();
  if (!title && !text) return null;
  const tone = calloutTones[block.tone] ?? calloutTones.info;
  const paragraphs = textParagraphs(text);
  return <aside className={s.callout} data-block="callout" data-tone={block.tone} aria-label={`${tone.label}: ${title || "Article note"}`}>
    <span className={s.calloutIcon} aria-hidden="true"><tone.Icon size={21} /></span>
    <div className={s.calloutBody}>
      <span className={s.calloutTone}>{tone.label}</span>
      {title ? <strong className={s.calloutTitle}>{title}</strong> : null}
      {paragraphs.map((paragraph, index) => <p key={index}><InlineText text={paragraph} teams={teams} /></p>)}
    </div>
  </aside>;
}

function TableContent({ block, teams }: { block: TableBlock; teams: boolean }) {
  const columns = block.columns.length ? block.columns : ["Column 1", "Column 2"];
  const rows = block.rows.filter(row => row.some(cell => cell.trim()));
  if (!rows.length) return null;
  const highlighted = new Set(block.highlightRows);
  const caption = block.caption.trim();
  return <div className={s.tableBlock} data-block="table">
    <div className={s.tablePanel} data-scrollable={rows.length > 10 ? "true" : undefined}>
      <div className={s.tableBar}>
        <span className={s.tableEyebrow}>Data table</span>
        {caption ? <p className={s.tableTitle}>{caption}</p> : null}
        {columns.length > 4 ? <span className={s.tableHint} aria-hidden="true"><ArrowsHorizontalIcon size={15} />Scroll to compare</span> : null}
      </div>
      <div className={s.tableScroll} role="region" tabIndex={0} aria-label={`${caption || "Data table"}, horizontally scrollable`}>
        <table style={{ minWidth: Math.max(560, columns.length * 100) }}>
          {caption ? <caption className={s.srOnly}>{caption}</caption> : null}
          <thead><tr>{columns.map((column, index) => <th scope="col" key={index}>{column}</th>)}</tr></thead>
          <tbody>{rows.map((row, rowIndex) => <tr key={rowIndex} data-highlight={highlighted.has(rowIndex) ? "true" : undefined}>
            {columns.map((_, cellIndex) => {
              const value = row[cellIndex] ?? "";
              return cellIndex === 0
                ? <th scope="row" key={cellIndex}><InlineText text={value} teams={teams} /></th>
                : <td key={cellIndex}><InlineText text={value} teams={teams} /></td>;
            })}
          </tr>)}</tbody>
        </table>
      </div>
    </div>
  </div>;
}

function VideoContent({ block }: { block: VideoBlock }) {
  if (!/^[A-Za-z0-9_-]{11}$/.test(block.videoId)) return null;
  const title = block.title.trim();
  const caption = block.caption.trim();
  return <figure className={s.videoBlock} data-block="video">
    <div className={s.videoCard}>
      <div className={s.videoFrame}><ArticleVideo videoId={block.videoId} title={title || "YouTube video"} /></div>
      {title || caption ? <figcaption className={s.videoMeta}>
        {title ? <strong className={s.videoTitle}><span className={s.videoEyebrow}>Watch</span>{title}</strong> : null}
        {caption ? <span className={s.videoCaption}>{caption}</span> : null}
      </figcaption> : null}
    </div>
  </figure>;
}

function CodeContent({ block }: { block: CodeBlockType }) {
  if (!block.text.trim()) return null;
  return <div className={s.codeWrap} data-block="code"><CodeBlock caption={block.caption} language={block.language || "text"} text={block.text} /></div>;
}

/* ------------------------------------------------------------------ *
 * Stats with a first-view count-up                                    *
 * Owner preference: no reduced-motion gate on the roll.               *
 * ------------------------------------------------------------------ */

type ParsedStat = { prefix: string; suffix: string; target: number; decimals: number; grouped: boolean };

function parseStatValue(raw: string): ParsedStat | null {
  const match = /-?\d[\d,]*(?:\.\d+)?/.exec(raw);
  if (!match || match.index === undefined) return null;
  const numeric = match[0];
  const target = Number(numeric.replace(/,/g, ""));
  if (!Number.isFinite(target)) return null;
  return { prefix: raw.slice(0, match.index), suffix: raw.slice(match.index + numeric.length), target, decimals: (numeric.split(".")[1] ?? "").length, grouped: numeric.includes(",") };
}
function formatStatValue(parsed: ParsedStat, value: number) {
  const rounded = parsed.decimals > 0 ? Number(value.toFixed(parsed.decimals)) : Math.round(value);
  const text = parsed.grouped
    ? rounded.toLocaleString("en-IN", { minimumFractionDigits: parsed.decimals, maximumFractionDigits: parsed.decimals })
    : rounded.toFixed(parsed.decimals);
  return `${parsed.prefix}${text}${parsed.suffix}`;
}

function CountUpStat({ raw }: { raw: string }) {
  const parsed = useMemo(() => parseStatValue(raw), [raw]);
  const node = useRef<HTMLSpanElement>(null);
  const visible = useRef(true);
  const started = useRef(false);
  const [current, setCurrent] = useState<number | null>(null);
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    if (!parsed) return;
    const element = node.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(entries => {
      const entry = entries[0];
      if (!entry) return;
      visible.current = entry.isIntersecting;
      if (entry.isIntersecting && !started.current) {
        started.current = true;
        setCurrent(0);
        setAnimating(true);
      }
    }, { threshold: 0.35 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [parsed]);

  useEffect(() => {
    if (!animating || !parsed) return;
    const duration = 900;
    let start: number | null = null;
    let previous: number | null = null;
    let elapsed = 0;
    let frame = 0;
    const tick = (now: number) => {
      if (start === null) { start = now; previous = now; }
      if (visible.current) elapsed += now - (previous ?? now);
      previous = now;
      const progress = Math.min(1, elapsed / duration);
      setCurrent(parsed.target * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) frame = window.requestAnimationFrame(tick);
      else { setCurrent(parsed.target); setAnimating(false); }
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [animating, parsed]);

  if (!parsed) return <>{raw}</>;
  return <span ref={node}>{current === null ? raw : formatStatValue(parsed, current)}</span>;
}

function StatsContent({ block, teams }: { block: StatsBlock; teams: boolean }) {
  const items = block.items.filter(item => item.label.trim() || item.value.trim() || item.note.trim());
  const title = block.title.trim();
  if (!items.length && !title) return null;
  return <section className={s.statsBlock} data-block="stats" aria-label={title || "Key numbers"}>
    {title ? <h3 className={s.blockTitle}><InlineText text={title} teams={teams} /></h3> : null}
    <dl className={s.statsList}>
      {items.map((item, index) => <div className={s.statItem} key={index}>
        {item.value.trim() ? <dd className={s.statValue}><CountUpStat raw={item.value} /></dd> : null}
        {item.label.trim() ? <dt className={s.statLabel}><InlineText text={item.label} teams={teams} /></dt> : null}
        {item.note.trim() ? <p className={s.statNote}><InlineText text={item.note} teams={teams} /></p> : null}
      </div>)}
    </dl>
  </section>;
}

function TimelineContent({ block }: { block: TimelineBlock }) {
  const items = block.items.filter(item => item.label.trim() || item.title.trim() || item.text.trim());
  const title = block.title.trim();
  if (!items.length && !title) return null;
  return <section className={s.timelineBlock} data-block="timeline" aria-label={title || "Timeline"}>
    {title ? <h3 className={s.blockTitle}>{title}</h3> : null}
    <ol className={s.timeline}>
      {items.map((item, index) => <li className={s.timelineItem} key={index}>
        <span className={s.timelineDot} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
        <div className={s.timelineCard}>
          {item.label.trim() ? <span className={s.timelineLabel}>{item.label}</span> : null}
          {item.title.trim() ? <strong className={s.timelineTitle}>{item.title}</strong> : null}
          {item.text.trim() ? <p className={s.timelineText}>{item.text}</p> : null}
        </div>
      </li>)}
    </ol>
  </section>;
}

function CtaContent({ block }: { block: CtaBlock }) {
  const links = block.links.filter(link => link.label.trim() || link.href.trim());
  const title = block.title.trim();
  if (!links.length && !title) return null;
  return <section className={s.ctaBlock} data-block="cta" aria-label={title || "Links"}>
    {title ? <h3 className={s.blockTitle}>{title}</h3> : null}
    {links.length ? <div className={s.ctaActions}>
      {links.map((link, index) => {
        const href = safeHref(link.href);
        const variant = link.variant === "primary" ? "primary" : "secondary";
        const label = link.label.trim() || "Read more";
        const icon = href && externalUrl.test(href) ? <ArrowUpRightIcon size={17} aria-hidden="true" /> : <ArrowRightIcon size={17} aria-hidden="true" />;
        return href
          ? <a key={index} className={s.control} data-variant={variant} {...linkAttributes(href)}>
            <span>{label}</span><span className={s.controlIcon} aria-hidden="true">{icon}</span>
          </a>
          : <span key={index} className={`${s.control} ${s.controlDisabled}`} data-variant={variant} aria-disabled="true">
            <span>{label}</span><span className={s.controlIcon} aria-hidden="true">{icon}</span>
          </span>;
      })}
    </div> : null}
  </section>;
}

function TeamsContent({ block }: { block: TeamsBlockType }) {
  const items = block.items.filter(item => item.name.trim() || item.code.trim() || safeImageSource(item.logo));
  const title = block.title.trim();
  if (!items.length && !title) return null;
  return <section className={s.teamsBlock} data-block="teams" data-layout={block.layout} aria-label={title || "Teams"}>
    {title ? <h3 className={s.blockTitle}>{title}</h3> : null}
    <div className={s.teamGrid}>
      {items.map((team, index) => {
        const name = team.name.trim() || team.code.trim() || "Team";
        const logo = safeImageSource(team.logo);
        const href = safeHref(team.href);
        const players = block.showPlayers ? team.players.map(player => player.trim()).filter(Boolean) : [];
        const card = <>
          <span className={s.teamLogo}>{logo
            ? <img src={logo} alt={name} width={48} height={48} loading="lazy" decoding="async" />
            : <span className={s.teamInitials} aria-hidden="true">{initials(name)}</span>}
          </span>
          <span className={s.teamBody}>
            <span className={s.teamTop}>
              <strong className={s.teamName}>{name}</strong>
              {team.code.trim() ? <span className={s.teamCode}>{team.code}</span> : null}
            </span>
            {players.length ? <span className={s.teamPlayers}>{players.map(player => <span className={s.playerChip} key={player}>{player}</span>)}</span> : null}
          </span>
          {href ? <span className={s.teamArrow} aria-hidden="true"><ArrowUpRightIcon size={16} /></span> : null}
        </>;
        return href
          ? <a className={s.teamCard} key={`${team.id || "team"}-${index}`} {...linkAttributes(href)}>{card}</a>
          : <div className={s.teamCard} key={`${team.id || "team"}-${index}`}>{card}</div>;
      })}
    </div>
  </section>;
}

function ResourcesContent({ block }: { block: ResourcesBlockType }) {
  const items = block.items.filter(item => item.name.trim());
  const title = block.title.trim();
  if (!items.length && !title) return null;
  return <section className={s.teamsBlock} data-block="resources" data-layout={block.layout} aria-label={title || "Apps and websites"}>
    {title ? <h3 className={s.blockTitle}>{title}</h3> : null}
    <div className={s.teamGrid}>{items.map(item => {
      const name = item.name.trim();
      const href = safeHref(item.href);
      const logo = safeImageSource(item.logo?.src || "");
      const card = <>
        <span className={`${s.teamLogo} ${s.resourceLogo}`}>{logo ? <img src={logo} alt={item.logo?.alt || name} width={56} height={56} style={item.logo ? resourceLogoStyle(item.logo) : undefined} loading="lazy" decoding="async" /> : <span className={s.teamInitials} aria-hidden="true">{initials(name)}</span>}</span>
        <span className={s.teamBody}><strong className={s.teamName}>{name}</strong>{item.description.trim() ? <span className={s.resourceDescription}>{item.description}</span> : null}</span>
        {href ? <span className={s.resourceAction}>{item.label.trim() || "Visit website"}<ArrowUpRightIcon size={16} aria-hidden="true" /></span> : null}
      </>;
      return href ? <a key={item.id} className={`${s.teamCard} ${s.resourceCard}`} {...linkAttributes(href)} aria-label={`${item.label.trim() || "Visit website"}: ${name}`}>{card}</a> : <div key={item.id} className={`${s.teamCard} ${s.resourceCard}`}>{card}</div>;
    })}</div>
  </section>;
}

function RelatedContent({ block, context }: { block: RelatedBlockType; context: ArticleBlockContext }) {
  const cards = block.ids.flatMap(id => {
    const card = context.related.find(item => item.id === id);
    return card && card.path && card.path !== "#" ? [card] : [];
  });
  if (!cards.length) return null;
  const title = block.title.trim() || "Read next";
  // Reuse the exact right-rail card (banner on top) in a three-up row.
  return <section className={s.nextReadBlock} data-block="related" aria-label={title}>
    <h3 className={s.blockTitle}>{title}</h3>
    <ul className={s.nextReadGrid} data-count={String(Math.min(cards.length, 3))}>
      {cards.map(card => <RelatedArticleCard card={card} key={card.id} />)}
    </ul>
  </section>;
}

function SourceContent({ block, context, teams }: { block: SourceBlockType; context: ArticleBlockContext; teams: boolean }) {
  const source = context.sources.find(item => item.id === block.sourceId);
  if (!source) return null;
  const href = safeHref(source.url);
  const label = source.title.trim() || source.url;
  return <p className={s.sourceBlock} data-block="source">
    <span className={s.sourceLabel}>Source:</span>{" "}
    {href ? <a {...linkAttributes(href)}><InlineText text={label} teams={teams} /></a> : <InlineText text={label} teams={teams} />}
    {source.publisher.trim() ? <span className={s.sourcePublisher}> ({source.publisher})</span> : null}
  </p>;
}

/* ------------------------------------------------------------------ *
 * FAQ                                                                 *
 * ------------------------------------------------------------------ */

function FaqEntry({ item, index, teams }: { item: { question: string; answer: string }; index: number; teams: boolean }) {
  const answer = item.answer.trim();
  const [typed, setTyped] = useState<string | null>(null);
  const timer = useRef<number | null>(null);
  const stopTyping = () => { if (timer.current !== null) { window.clearInterval(timer.current); timer.current = null; } };
  useEffect(() => stopTyping, []);
  const paragraphs = textParagraphs(answer).map((paragraph, paragraphIndex) => <p key={paragraphIndex}><InlineText text={paragraph} teams={teams} /></p>);
  return <details className={s.faqItem} onToggle={event => {
    stopTyping();
    if (!event.currentTarget.open || !answer) { setTyped(null); return; }
    // Reader-facing typing animation on open. The full answer always exists in
    // the markup before interaction, so crawlers and no-JS readers keep the text.
    setTyped("");
    let shown = 0;
    const step = Math.max(1, Math.ceil(answer.length / 75));
    timer.current = window.setInterval(() => {
      shown += step;
      if (shown >= answer.length) { stopTyping(); setTyped(null); }
      else setTyped(answer.slice(0, shown));
    }, 14);
  }}>
    <summary className={s.faqQuestion}>
      <span className={s.faqIndex} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
      <span className={s.faqText}>{item.question.trim() || "Question"}</span>
      <CaretDownIcon className={s.faqChevron} size={17} aria-hidden="true" />
    </summary>
    <div className={s.faqAnswer}>
      {typed === null ? paragraphs : <div className={s.faqTypeWrap}>
        {/* Invisible copy reserves the final height before typing starts. */}
        <div className={s.faqSizer} aria-hidden="true">{paragraphs}</div>
        <p className={s.faqTyping}>{typed}<span className={s.faqCaret} aria-hidden="true" /></p>
      </div>}
    </div>
  </details>;
}

function FaqContent({ block, teams }: { block: FaqBlock; teams: boolean }) {
  const items = block.items.filter(item => item.question.trim() || item.answer.trim());
  const title = block.title.trim();
  if (!items.length && !title) return null;
  const jsonLd = items.length
    ? JSON.stringify({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: items.map(item => ({
        "@type": "Question",
        name: item.question.trim(),
        acceptedAnswer: { "@type": "Answer", text: item.answer.trim() },
      })),
    }).replace(/</g, "\\u003c")
    : "";
  return <section className={s.faqBlock} data-block="faq" aria-label={title || "Questions and answers"}>
    {title ? <h3 className={s.blockTitle}>{title}</h3> : null}
    <div className={s.faqList}>
      {items.map((item, index) => <FaqEntry item={item} index={index} teams={teams} key={index} />)}
    </div>
    {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} /> : null}
  </section>;
}

/* ------------------------------------------------------------------ *
 * Compare (before/after reveal)                                       *
 * ------------------------------------------------------------------ */

function CompareContent({ block }: { block: CompareBlock }) {
  const before = block.before && safeImageSource(block.before.src) ? block.before : null;
  const after = block.after && safeImageSource(block.after.src) ? block.after : null;
  const [position, setPosition] = useState(50);
  const stage = useRef<HTMLDivElement | null>(null);
  const dragging = useRef(false);
  const title = block.title.trim();
  const beforeLabel = block.beforeLabel.trim() || "Before";
  const afterLabel = block.afterLabel.trim() || "After";
  const clamp = (value: number) => Math.max(0, Math.min(100, value));
  const moveTo = (clientX: number) => {
    const rect = stage.current?.getBoundingClientRect();
    if (!rect || !rect.width) return;
    setPosition(clamp(((clientX - rect.left) / rect.width) * 100));
  };
  if (!before || !after) return null;
  const ratio = after.width && after.height && after.width > 0 && after.height > 0 ? after.width / after.height : 16 / 9;
  return <figure className={s.compareBlock} data-block="compare" aria-label={title || "Before and after comparison"}>
    {title ? <h3 className={s.blockTitle}>{title}</h3> : null}
    <div
      ref={stage}
      className={s.compareStage}
      style={{ aspectRatio: String(Math.max(0.9, Math.min(2.4, ratio))) }}
      onDragStart={event => event.preventDefault()}
    >
      <div className={s.comparePane} data-pane="after">
        <EditorImagePicture image={after} />
        <span className={s.compareLabel} data-side="after">{afterLabel}</span>
      </div>
      <div className={s.comparePane} data-pane="before" style={{ clipPath: `inset(0 ${Math.max(0, Math.min(100, 100 - position))}% 0 0)` }}>
        <EditorImagePicture image={before} />
        <span className={s.compareLabel} data-side="before">{beforeLabel}</span>
      </div>
      <div className={s.compareDivider} style={{ left: `${clamp(position)}%` }}>
        <span
          className={s.compareHandle}
          role="slider"
          tabIndex={0}
          aria-label="Reveal the before and after images"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(position)}
          aria-valuetext={`${Math.round(position)} percent of the ${beforeLabel} image shown`}
          onPointerDown={event => {
            event.preventDefault();
            dragging.current = true;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={event => { if (dragging.current) { event.preventDefault(); moveTo(event.clientX); } }}
          onPointerUp={event => {
            dragging.current = false;
            if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
          }}
          onPointerCancel={() => { dragging.current = false; }}
          onLostPointerCapture={() => { dragging.current = false; }}
          onKeyDown={event => {
            const step = event.shiftKey ? 1 : 5;
            if (event.key === "ArrowLeft") { event.preventDefault(); setPosition(value => clamp(value - step)); }
            else if (event.key === "ArrowRight") { event.preventDefault(); setPosition(value => clamp(value + step)); }
            else if (event.key === "Home") { event.preventDefault(); setPosition(0); }
            else if (event.key === "End") { event.preventDefault(); setPosition(100); }
          }}
        >
          <ArrowsHorizontalIcon className={s.compareGrip} size={17} aria-hidden="true" />
        </span>
      </div>
    </div>
  </figure>;
}

/* ------------------------------------------------------------------ *
 * Checklist                                                           *
 * ------------------------------------------------------------------ */

function ChecklistContent({ block, teams }: { block: ChecklistBlockType; teams: boolean }) {
  const items = block.items.map(item => item.trim()).filter(Boolean);
  const title = block.title.trim();
  if (!items.length && !title) return null;
  return <section className={s.checklistBlock} data-block="checklist" aria-label={title || "Key points"}>
    {title ? <h3 className={s.blockTitle}>{title}</h3> : null}
    <ul className={s.checklist}>
      {items.map((item, index) => <li className={s.checkItem} key={index}>
        <span className={s.checkIcon} aria-hidden="true"><CheckIcon size={14} weight="bold" /></span>
        <span className={s.checkText}><InlineText text={item} teams={teams} /></span>
      </li>)}
    </ul>
  </section>;
}

/* ------------------------------------------------------------------ *
 * Quick facts                                                         *
 * ------------------------------------------------------------------ */

function FactsContent({ block, teams }: { block: FactsBlock; teams: boolean }) {
  const items = block.items.filter(item => item.label.trim() && item.value.trim());
  const title = block.title.trim();
  if (!items.length && !title) return null;
  return <section className={s.factsBlock} data-block="facts" aria-label={title || "Quick facts"}>
    {title ? <h3 className={s.blockTitle}>{title}</h3> : null}
    <dl className={s.factsList}>
      {items.map((item, index) => <div className={s.factRow} key={index}>
        <dt>{item.label.trim()}</dt>
        <dd><InlineText text={item.value.trim()} teams={teams} /></dd>
      </div>)}
    </dl>
  </section>;
}

/* ------------------------------------------------------------------ *
 * Countdown                                                           *
 * ------------------------------------------------------------------ */

function countdownParts(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(total / 86400), hours: Math.floor((total % 86400) / 3600), minutes: Math.floor((total % 3600) / 60), seconds: total % 60 };
}
function CountdownContent({ block }: { block: CountdownBlock }) {
  const raw = block.target.trim();
  const target = raw
    ? new Date(/[zZ]|[+-]\d{2}:\d{2}$/.test(raw) ? raw : `${raw}:00+05:30`)
    : null;
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);
  const title = block.title.trim();
  if (!target || !Number.isFinite(target.getTime())) return null;
  const istDay = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(target);
  const istTime = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(target).toUpperCase();
  const ended = now !== null && target.getTime() <= now;
  const parts = countdownParts(target.getTime() - (now ?? target.getTime()));
  const cells = [["Days", parts.days], ["Hours", parts.hours], ["Minutes", parts.minutes], ["Seconds", parts.seconds]] as const;
  return <section className={s.countdownBlock} data-block="countdown" aria-label={title || "Event countdown"}>
    {title ? <h3 className={s.blockTitle}>{title}</h3> : null}
    <p className={s.countdownTarget}><TimerIcon size={15} aria-hidden="true" /><span>Target</span><time dateTime={target.toISOString()}>{istDay}{" \u00b7 "}{istTime} IST</time></p>
    {ended
      ? <div className={s.countdownEnded} role="status">
        <span className={s.countdownEndedLabel}>Countdown complete</span>
        <strong>{block.endedText.trim() || "The event has started."}</strong>
      </div>
      : <div className={s.countdownClock} role="timer" aria-live="off">
        {now === null
          ? cells.map(([label]) => <div className={s.countdownCell} key={label} aria-hidden="true"><strong>--</strong><span>{label}</span></div>)
          : cells.map(([label, value], index) => <Fragment key={label}>
            {index > 0 ? <span className={s.countdownColon} aria-hidden="true">:</span> : null}
            <div className={s.countdownCell}>
              <strong key={value}>{String(value).padStart(2, "0")}</strong>
              <span>{label}</span>
            </div>
          </Fragment>)}
      </div>}
    {block.note.trim() ? <p className={s.countdownNote}>{block.note.trim()}</p> : null}
  </section>;
}

/* ------------------------------------------------------------------ *
 * Image hotspots                                                      *
 * ------------------------------------------------------------------ */

function HotspotsContent({ block, teams }: { block: HotspotsBlock; teams: boolean }) {
  const image = block.image && safeImageSource(block.image.src) ? block.image : null;
  const points = block.points.filter(point => point.label.trim());
  const [active, setActive] = useState<number | null>(null);
  const title = block.title.trim();
  if (!image || !points.length) return null;
  const point = active === null ? null : points[active];
  const tooltipId = active === null ? undefined : `hotspot-${block.id}-${active}`;
  return <section className={s.hotspotsBlock} data-block="hotspots" aria-label={title || "Annotated image"}>
    {title ? <h3 className={s.blockTitle}>{title}</h3> : null}
    <div className={s.hotspotStage}>
      <div className={s.hotspotMedia}><EditorImagePicture image={image} /></div>
      {points.map((item, index) => <button
        type="button"
        key={item.id || index}
        className={s.hotspotDot}
        style={{ left: `${Math.max(0, Math.min(100, item.x))}%`, top: `${Math.max(0, Math.min(100, item.y))}%` }}
        aria-label={`Point ${index + 1}: ${item.label.trim()}`}
        aria-expanded={active === index}
        aria-controls={active === index ? tooltipId : undefined}
        data-active={active === index}
        onClick={() => setActive(current => current === index ? null : index)}
      >{index + 1}</button>)}
      {point && active !== null ? <div
        className={s.hotspotTooltip}
        id={tooltipId}
        role="group"
        aria-label={`Point ${active + 1}: ${point.label.trim()}`}
        style={{
          left: `clamp(97px, ${Math.max(0, Math.min(100, point.x))}%, calc(100% - 97px))`,
          top: `${Math.max(0, Math.min(100, point.y))}%`,
        }}
        data-placement={point.y > 52 ? "above" : "below"}
      >
        <div className={s.hotspotTooltipBody}>
          <strong><span className={s.hotspotTooltipIndex} aria-hidden="true">{String(active + 1).padStart(2, "0")}</span>{point.label.trim()}</strong>
          {point.text.trim() ? <p><InlineText text={point.text} teams={teams} /></p> : null}
          {point.href.trim() && safeHref(point.href) ? <a className={s.hotspotLink} {...linkAttributes(safeHref(point.href))}>Read more<ArrowUpRightIcon size={13} aria-hidden="true" /></a> : null}
        </div>
        <button type="button" className={s.hotspotTooltipClose} aria-label="Close point" onClick={() => setActive(null)}><XIcon size={10} aria-hidden="true" /></button>
      </div> : null}
    </div>
    <ul className={s.srOnly}>{points.map((item, index) => <li key={item.id || index}>{item.label.trim()}{item.text.trim() ? `: ${item.text.trim()}` : ""}</li>)}</ul>
    <ImageCaption image={image} />
  </section>;
}

/* ------------------------------------------------------------------ *
 * Reader poll                                                         *
 * ------------------------------------------------------------------ */

let accountSessionPromise: Promise<boolean> | null = null;
/** One cached, boolean-only session probe shared by every poll on the page. */
function accountSession(force = false) { if (force) accountSessionPromise = null;
  if (!accountSessionPromise) {
    accountSessionPromise = fetch("/api/accounts/session", { cache: "no-store", headers: { accept: "application/json" } })
      .then(response => response.ok ? response.json() : null)
      .then(data => data?.signedIn === true)
      .catch(() => false);
  }
  return accountSessionPromise;
}

function PollContent({ block, teams }: { block: PollBlock; teams: boolean }) {
  const options = block.options.filter(option => option.label.trim());
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [total, setTotal] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [returnTo, setReturnTo] = useState("/");
  const [session, setSession] = useState<boolean | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const authPanel = useRef<HTMLDivElement | null>(null);
  const storageKey = `infirals-poll-${block.id}`;
  useEffect(() => {
    let live = true;
    accountSession().then(value => { if (live) setSession(value); });
    try { const saved = window.localStorage.getItem(storageKey); if (saved) window.setTimeout(() => setChoice(saved), 0); } catch { /* private mode */ }
    fetch(`/api/content/polls/${encodeURIComponent(block.id)}`, { headers: { accept: "application/json" } })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (!live || !data) return;
        setCounts(data.counts ?? {}); setTotal(Number(data.total) || 0);
        if (typeof data.voted === "string" && data.voted) setChoice(data.voted);
      })
      .catch(() => undefined);
    return () => { live = false; };
  }, [block.id, storageKey]);
  useEffect(() => {
    if (!block.expiresEnabled || !block.expiresAt) return;
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, [block.expiresEnabled, block.expiresAt]);
  useEffect(() => { if (loginOpen) authPanel.current?.querySelector<HTMLElement>("a")?.focus(); }, [loginOpen]);
  function openSignIn() {
    setReturnTo(`${window.location.pathname}${window.location.search}`);
    setLoginOpen(true);
    // If the reader signed in another tab, clear the prompt once that is confirmed.
    void accountSession(true).then(signedIn => { setSession(signedIn); if (signedIn) setLoginOpen(false); });
  }
  async function vote(optionId: string) {
    if (busy || choice || loginOpen || expired || !optionId) return;
    if (session === false) { openSignIn(); return; }
    if (session === null) {
      setBusy(true);
      const signedIn = await accountSession();
      setSession(signedIn);
      setBusy(false);
      if (!signedIn) { openSignIn(); return; }
    }
    setBusy(true);
    try {
      const response = await fetch(`/api/content/polls/${encodeURIComponent(block.id)}`, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ optionId }),
      });
      if (response.status === 401) { setSession(false); openSignIn(); return; }
      if (!response.ok) throw new Error("Vote failed");
      const data = await response.json();
      setCounts(data.counts ?? {}); setTotal(Number(data.total) || 0); setChoice(optionId);
      try { window.localStorage.setItem(storageKey, optionId); } catch { /* private mode */ }
      notify.success("Thanks for voting!");
    } catch {
      notify.error("Your vote could not be saved. Please try again.");
    } finally { setBusy(false); }
  }
  if (!options.length || !block.question.trim()) return null;
  const expiryTime = block.expiresEnabled && block.expiresAt ? Date.parse(`${block.expiresAt}+05:30`) : NaN;
  const expired = now > 0 && Number.isFinite(expiryTime) && now >= expiryTime;
  const showResults = counts !== null && (expired || choice !== null);
  return <section className={s.pollBlock} data-block="poll" data-locked={loginOpen || undefined} data-results={showResults || undefined} data-expired={expired || undefined} aria-label={block.title.trim() || "Reader poll"}>
    <div className={s.pollHead}>
      <span className={s.pollIcon} aria-hidden="true"><ThumbsUpIcon size={19} /></span>
      <div className={s.pollHeading}>
        <span className={s.pollEyebrow}>{block.title.trim() || "Reader poll"}{expired ? <span className={s.pollClosed}>Closed</span> : null}</span>
        <h3 className={s.pollQuestion}><InlineText text={block.question.trim()} teams={teams} /></h3>
      </div>
    </div>
    <div className={s.pollStage}>
      <div className={s.pollOptions} data-locked={loginOpen || undefined} role="group" aria-label={block.question.trim()} aria-hidden={loginOpen || undefined}>
        {options.map((option, index) => {
          const count = counts?.[option.id] ?? 0;
          const percent = total > 0 ? Math.round((count / total) * 100) : 0;
          return <button
            type="button"
            key={option.id}
            className={s.pollOption}
            data-chosen={choice === option.id}
            aria-pressed={choice === option.id}
            aria-label={showResults ? `${option.label.trim()}: ${percent} percent` : option.label.trim()}
            disabled={busy || !!choice || loginOpen || expired}
            onClick={() => void vote(option.id)}
          >
            <span className={s.pollOptionMark} aria-hidden="true">{showResults && choice === option.id ? <CheckIcon size={12} weight="bold" /> : String.fromCharCode(65 + index)}</span>
            <span className={s.pollOptionLabel}><InlineText text={option.label.trim()} teams={teams} /></span>
            {showResults ? <span className={s.pollPercent}>{percent}%</span> : <span className={s.pollOptionCue} aria-hidden="true"><ArrowRightIcon size={13} /></span>}
            {showResults ? <span className={s.pollFill} style={{ width: `${percent}%` }} aria-hidden="true" /> : null}
          </button>;
        })}
      </div>
      {loginOpen ? <div className={s.pollAuth} ref={authPanel} role="dialog" aria-modal="false" aria-label="Sign in to vote">
        <span className={s.pollAuthIcon} aria-hidden="true"><LockSimpleIcon size={16} /></span>
        <div className={s.pollAuthCopy}>
          <strong>Sign in to vote</strong>
          <p>Sign in to cast your vote and see the results.</p>
        </div>
        <div className={s.pollAuthActions}>
          <a className={s.pollAuthPrimary} href={`/auth?returnTo=${encodeURIComponent(returnTo)}`}>Sign in</a>
          <a className={s.pollAuthSecondary} href={`/auth?view=signup&returnTo=${encodeURIComponent(returnTo)}`}>Create account</a>
        </div>
        <button type="button" className={s.pollAuthClose} onClick={() => setLoginOpen(false)}>Not now</button>
      </div> : null}
    </div>
  </section>;
}

/* ------------------------------------------------------------------ *
 * Public exports                                                      *
 * ------------------------------------------------------------------ */

/**
 * Ordered blocks for one section; legacy drafts convert exactly like
 * sectionBlocks() in the shared model. This stays local (with type-only model
 * imports above) so no admin module code is bundled on public article pages.
 */
function sectionContentBlocks(section: EditorSection): EditorBlock[] {
  if (Array.isArray(section.blocks)) return section.blocks;
  const blocks: EditorBlock[] = [];
  if (section.image) blocks.push({ id: `legacy-image-${section.id}`, type: "image", image: section.image, placement: section.placement, width: section.imageWidth ?? 100 });
  if (section.text.trim()) blocks.push({ id: `legacy-text-${section.id}`, type: "text", text: section.text });
  for (const block of section.codeBlocks ?? []) if (block.text.trim()) blocks.push({ id: block.id, type: "code", caption: block.caption, language: block.language, text: block.text });
  return blocks;
}

function BlockContent({ block, context }: { block: EditorBlock; context: ArticleBlockContext }) {
  const teams = context.kind === "news";
  switch (block.type) {
    case "text": return <TextContent text={block.text} teams={teams} />;
    case "image": return <ImageContent block={block} />;
    case "gallery": return <GalleryContent block={block} />;
    case "slideshow": return <SlideshowContent block={block} />;
    case "quote": return <QuoteContent block={block} teams={teams} />;
    case "callout": return <CalloutContent block={block} teams={teams} />;
    case "table": return <TableContent block={block} teams={teams} />;
    case "video": return <VideoContent block={block} />;
    case "code": return <CodeContent block={block} />;
    case "stats": return <StatsContent block={block} teams={teams} />;
    case "timeline": return <TimelineContent block={block} />;
    case "cta": return <CtaContent block={block} />;
    case "teams": return <TeamsContent block={block} />;
    case "resources": return <ResourcesContent block={block} />;
    case "related": return <RelatedContent block={block} context={context} />;
    case "source": return <SourceContent block={block} context={context} teams={teams} />;
    case "faq": return <FaqContent block={block} teams={teams} />;
    case "compare": return <CompareContent block={block} />;
    case "checklist": return <ChecklistContent block={block} teams={teams} />;
    case "facts": return <FactsContent block={block} teams={teams} />;
    case "countdown": return <CountdownContent block={block} />;
    case "hotspots": return <HotspotsContent block={block} teams={teams} />;
    case "poll": return <PollContent block={block} teams={teams} />;
    default: return null;
  }
}

/** Every block of one section, in authored order. No heading is rendered here. */
export function ArticleSectionContent({ section, context }: { section: EditorSection; context: ArticleBlockContext }) {
  return <ArticleBlocks blocks={sectionContentBlocks(section)} context={context} />;
}

/** Ordered blocks; each block root is a direct child of the reading surface. */
export function ArticleBlocks({ blocks, context }: { blocks: EditorBlock[]; context: ArticleBlockContext }) {
  return <>
    {blocks.map(block => <Fragment key={block.id || block.type}>
      <BlockContent block={block} context={context} />
    </Fragment>)}
  </>;
}









