"use client";

import type {EditorBlock} from "@/lib/admin/article-editor-model";
import type {BlockEditorSharedProps} from "./block-types";
import {TextBlockEditor} from "./text-block";
import {ImageBlockEditor} from "./image-block";
import {GalleryBlockEditor} from "./gallery-block";
import {SlideshowBlockEditor} from "./slideshow-block";
import {QuoteBlockEditor} from "./quote-block";
import {CalloutBlockEditor} from "./callout-block";
import {TableBlockEditor} from "./table-block";
import {VideoBlockEditor} from "./video-block";
import {CodeBlockEditor} from "./code-block";
import {StatsBlockEditor} from "./stats-block";
import {TimelineBlockEditor} from "./timeline-block";
import {CtaBlockEditor} from "./cta-block";
import {TeamsBlockEditor} from "./teams-block";
import {ResourcesBlockEditor} from "./resources-block";
import {RelatedBlockEditor} from "./related-block";
import {SourceBlockEditor} from "./source-block";
import {FaqBlockEditor} from "./faq-block";
import {CompareBlockEditor} from "./compare-block";
import {ChecklistBlockEditor} from "./checklist-block";
import {FactsBlockEditor} from "./facts-block";
import {CountdownBlockEditor} from "./countdown-block";
import {HotspotsBlockEditor} from "./hotspots-block";
import {PollBlockEditor} from "./poll-block";

/** Inline editor dispatcher: one component per block type under ./ */
export function BlockEditor({block,onChange,media,articles,sources,articleId}:BlockEditorSharedProps&{block:EditorBlock}){
  switch(block.type){
    case "text":return <TextBlockEditor block={block} onChange={onChange}/>;
    case "image":return <ImageBlockEditor block={block} onChange={onChange} media={media}/>;
    case "gallery":return <GalleryBlockEditor block={block} onChange={onChange} media={media}/>;
    case "slideshow":return <SlideshowBlockEditor block={block} onChange={onChange} media={media}/>;
    case "quote":return <QuoteBlockEditor block={block} onChange={onChange}/>;
    case "callout":return <CalloutBlockEditor block={block} onChange={onChange}/>;
    case "table":return <TableBlockEditor block={block} onChange={onChange}/>;
    case "video":return <VideoBlockEditor block={block} onChange={onChange}/>;
    case "code":return <CodeBlockEditor block={block} onChange={onChange}/>;
    case "stats":return <StatsBlockEditor block={block} onChange={onChange}/>;
    case "timeline":return <TimelineBlockEditor block={block} onChange={onChange}/>;
    case "cta":return <CtaBlockEditor block={block} onChange={onChange}/>;
    case "teams":return <TeamsBlockEditor block={block} onChange={onChange}/>;
    case "resources":return <ResourcesBlockEditor block={block} onChange={onChange} media={media}/>;
    case "related":return <RelatedBlockEditor block={block} onChange={onChange} articles={articles} articleId={articleId}/>;
    case "source":return <SourceBlockEditor block={block} onChange={onChange} sources={sources}/>;
    case "faq":return <FaqBlockEditor block={block} onChange={onChange}/>;
    case "compare":return <CompareBlockEditor block={block} onChange={onChange} media={media}/>;
    case "checklist":return <ChecklistBlockEditor block={block} onChange={onChange}/>;
    case "facts":return <FactsBlockEditor block={block} onChange={onChange}/>;
    case "countdown":return <CountdownBlockEditor block={block} onChange={onChange}/>;
    case "hotspots":return <HotspotsBlockEditor block={block} onChange={onChange} media={media}/>;
    case "poll":return <PollBlockEditor block={block} onChange={onChange}/>;
  }
}
