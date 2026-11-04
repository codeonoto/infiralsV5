import type {EditorBlock,EditorImage,EditorSource} from "@/lib/admin/article-editor-model";
import type {RoomArticle} from "@/lib/admin/article-room";

export type TextBlock=Extract<EditorBlock,{type:"text"}>;
export type ImageBlock=Extract<EditorBlock,{type:"image"}>;
export type GalleryBlock=Extract<EditorBlock,{type:"gallery"}>;
export type SlideshowBlock=Extract<EditorBlock,{type:"slideshow"}>;
export type QuoteBlock=Extract<EditorBlock,{type:"quote"}>;
export type CalloutBlock=Extract<EditorBlock,{type:"callout"}>;
export type TableBlock=Extract<EditorBlock,{type:"table"}>;
export type VideoBlock=Extract<EditorBlock,{type:"video"}>;
export type CodeBlockContent=Extract<EditorBlock,{type:"code"}>;
export type StatsBlock=Extract<EditorBlock,{type:"stats"}>;
export type TimelineBlock=Extract<EditorBlock,{type:"timeline"}>;
export type CtaBlock=Extract<EditorBlock,{type:"cta"}>;
export type TeamsBlock=Extract<EditorBlock,{type:"teams"}>;
export type ResourcesBlock=Extract<EditorBlock,{type:"resources"}>;
export type RelatedBlock=Extract<EditorBlock,{type:"related"}>;
export type SourceBlock=Extract<EditorBlock,{type:"source"}>;
export type FaqBlock=Extract<EditorBlock,{type:"faq"}>;
export type CompareBlock=Extract<EditorBlock,{type:"compare"}>;
export type ChecklistBlock=Extract<EditorBlock,{type:"checklist"}>;
export type FactsBlock=Extract<EditorBlock,{type:"facts"}>;
export type CountdownBlock=Extract<EditorBlock,{type:"countdown"}>;
export type HotspotsBlock=Extract<EditorBlock,{type:"hotspots"}>;
export type PollBlock=Extract<EditorBlock,{type:"poll"}>;

/** Props every inline block editor receives from the block list. */
export type BlockEditorSharedProps={
  onChange:(block:EditorBlock)=>void;
  media:EditorImage[];
  articles:RoomArticle[];
  sources:EditorSource[];
  articleId:string;
};
