"use client";

import type {Icon} from "@phosphor-icons/react";
import {ArrowsLeftRightIcon,BookmarkSimpleIcon,CardsIcon,ChartBarIcon,ChatsCircleIcon,ClockCounterClockwiseIcon,CodeIcon,ImageIcon,ImagesIcon,InfoIcon,LightbulbIcon,ListChecksIcon,MegaphoneIcon,MapPinIcon,QuotesIcon,SlideshowIcon,TableIcon,TextAlignLeftIcon,ThumbsUpIcon,TimerIcon,UsersThreeIcon,VideoCameraIcon} from "@phosphor-icons/react";
import {galleryLayouts,type EditorBlock,type EditorBlockType} from "@/lib/admin/article-editor-model";

/** Human names shared by the palette, the block headers and the collapsed summaries. */
export const blockLabels:Record<EditorBlockType,string>={
  text:"Text",
  image:"Image",
  gallery:"Gallery",
  slideshow:"Slideshow",
  quote:"Quote",
  callout:"Callout",
  table:"Table",
  video:"Video",
  code:"Code",
  stats:"Stats",
  timeline:"Timeline",
  cta:"Call to action",
  teams:"Teams",
  resources:"App / website",
  related:"Related articles",
  source:"Source",
  faq:"FAQ",
  compare:"Comparison",
  checklist:"Checklist",
  facts:"Quick facts",
  countdown:"Countdown",
  hotspots:"Image hotspots",
  poll:"Reader poll",
};

export const blockDescriptions:Record<EditorBlockType,string>={
  text:"Paragraphs, lists, links and inline code",
  image:"One image with placement, width and alt text",
  gallery:"2-10 images in a grid, mosaic or film strip",
  slideshow:"Auto-playing slides with captions",
  quote:"Editorial pull quote with attribution",
  callout:"Info, tip, warning, prediction or note",
  table:"Rows, columns and highlighted rows",
  video:"YouTube embed from a URL or video id",
  code:"Commands or code with a caption",
  stats:"Label, figure and note cards",
  timeline:"A dated sequence of events",
  cta:"Primary and secondary buttons",
  teams:"Team logo, name, code and roster",
  resources:"Logo, name and a download, purchase or website link",
  related:"In-body cards from published articles",
  source:"Cite a saved source inline",
  faq:"Accessible accordion of questions and answers",
  compare:"Before/after image comparison slider",
  checklist:"Accent check list of key points",
  facts:"Label and value rows for event details",
  countdown:"Live countdown to an event date and time",
  hotspots:"Image with clickable numbered points",
  poll:"Reader vote with percentage results",
};

export const blockIcons:Record<EditorBlockType,Icon>={
  text:TextAlignLeftIcon,
  image:ImageIcon,
  gallery:ImagesIcon,
  slideshow:SlideshowIcon,
  quote:QuotesIcon,
  callout:InfoIcon,
  table:TableIcon,
  video:VideoCameraIcon,
  code:CodeIcon,
  stats:ChartBarIcon,
  timeline:ClockCounterClockwiseIcon,
  cta:MegaphoneIcon,
  teams:UsersThreeIcon,
  resources:CardsIcon,
  related:CardsIcon,
  source:BookmarkSimpleIcon,
  faq:ChatsCircleIcon,
  compare:ArrowsLeftRightIcon,
  checklist:ListChecksIcon,
  facts:LightbulbIcon,
  countdown:TimerIcon,
  hotspots:MapPinIcon,
  poll:ThumbsUpIcon,
};

const plainText=(value:string,limit=90)=>{
  const text=value
    .replace(/```[\s\S]*?```/g," code ")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g,"$1")
    .replace(/[#*_`>~|-]+/g," ")
    .replace(/\s+/g," ")
    .trim();
  return text.length>limit?`${text.slice(0,limit-1).trimEnd()}...`:text;
};

/** One-line description shown in a collapsed block and under its header. */
export function blockSummary(block:EditorBlock):string{
  switch(block.type){
    case "text":return plainText(block.text)||"Empty text block";
    case "image":return block.image?`${block.image.alt.trim()||"Untitled image"} - ${block.placement}${block.width?` - ${block.width}%`:""}`:"No image selected";
    case "gallery":return `${block.images.length} ${block.images.length===1?"image":"images"} · ${galleryLayouts[block.layout]}`;
    case "slideshow":return `${block.images.length} ${block.images.length===1?"slide":"slides"} · ${block.autoplay?`autoplay every ${Math.round(block.interval/1000)}s`:"manual"}`;
    case "quote":return plainText(block.attribution||block.text)||"Empty quote";
    case "callout":return `${block.tone.charAt(0).toUpperCase()+block.tone.slice(1)}${block.title.trim()?` · ${block.title.trim()}`:block.text.trim()?` · ${plainText(block.text,60)}`:""}`;
    case "table":return `${block.rows.length} ${block.rows.length===1?"row":"rows"} × ${block.columns.length} ${block.columns.length===1?"column":"columns"}${block.caption.trim()?` · ${block.caption.trim()}`:""}`;
    case "video":return block.videoId?`YouTube · ${block.videoId}`:"No video selected";
    case "code":return `${block.language||"text"}${block.caption.trim()?` · ${plainText(block.caption,60)}`:""}`;
    case "stats":return `${block.items.length} ${block.items.length===1?"figure":"figures"}${block.title.trim()?` · ${block.title.trim()}`:""}`;
    case "timeline":return `${block.items.length} ${block.items.length===1?"event":"events"}${block.title.trim()?` · ${block.title.trim()}`:""}`;
    case "cta":return `${block.links.length} ${block.links.length===1?"button":"buttons"}${block.title.trim()?` · ${block.title.trim()}`:""}`;
    case "teams":return `${block.items.length} ${block.items.length===1?"team":"teams"} · ${block.layout==="grid"?"cards":"rows"}${block.showPlayers?" · rosters":""}`;
    case "resources":return `${block.items.length} ${block.items.length===1?"app or website":"apps and websites"} · ${block.layout==="grid"?"cards":"rows"}`;
    case "related":return `${block.ids.length} ${block.ids.length===1?"article":"articles"}`;
    case "source":return block.sourceId?`Source · ${block.sourceId}`:"No source selected";
    case "faq":return `${block.items.length} ${block.items.length===1?"question":"questions"}${block.title.trim()?` · ${block.title.trim()}`:""}`;
    case "compare":{
      const state=block.before&&block.after?"Before and after images":block.before?"Before image only":block.after?"After image only":"No images yet";
      return `${state}${block.caption.trim()?` · ${plainText(block.caption,60)}`:""}`;
    }
    case "checklist":return `${block.items.length} ${block.items.length===1?"point":"points"}${block.title.trim()?` · ${block.title.trim()}`:""}`;
    case "facts":return `${block.items.length} ${block.items.length===1?"fact":"facts"}${block.title.trim()?` · ${block.title.trim()}`:""}`;
    case "countdown":return block.target?`Countdown · ${block.target.replace("T"," ")}`:"No date set";
    case "hotspots":return `${block.points.length} ${block.points.length===1?"point":"points"}${block.image?` · ${block.image.alt.trim()||"image"}`:" · no image"}`;
    case "poll":return `${block.options.filter(option=>option.label.trim()).length} options${block.question.trim()?` · ${plainText(block.question,60)}`:""}`;
  }
}

export const blockPalette=Object.entries(blockLabels).map(([type,label])=>({type:type as EditorBlockType,label,description:blockDescriptions[type as EditorBlockType],icon:blockIcons[type as EditorBlockType]}));


