"use client";

import {useState} from "react";
import {PlayCircleIcon,WarningCircleIcon} from "@phosphor-icons/react";
import {videoIdFromInput} from "@/lib/admin/article-editor-model";
import {AdminField} from "../../admin-ui";
import type {VideoBlock} from "./block-types";
import b from "./blocks.module.css";

export function VideoBlockEditor({block,onChange}:{block:VideoBlock;onChange:(block:VideoBlock)=>void}){
  const [input,setInput]=useState(block.videoId?`https://www.youtube.com/watch?v=${block.videoId}`:"");
  function apply(value:string){
    setInput(value);
    const videoId=videoIdFromInput(value);
    if(videoId!==block.videoId)onChange({...block,videoId});
  }
  return <div className={b.blockFields}>
    <AdminField label="YouTube URL or video id"><input value={input} inputMode="url" placeholder="https://www.youtube.com/watch?v=..." onChange={event=>apply(event.target.value)} onBlur={()=>{const videoId=videoIdFromInput(input);if(videoId)setInput(`https://www.youtube.com/watch?v=${videoId}`);}}/></AdminField>
    {block.videoId?<p className={b.videoReady}><PlayCircleIcon size={17} aria-hidden="true"/> YouTube video ready - <code>{block.videoId}</code></p>:<p className={b.error} role="status"><WarningCircleIcon size={15} aria-hidden="true"/> Add a YouTube URL or an 11-character video id so readers see the embed.</p>}
    <div className={b.twoColumns}>
      <AdminField label="Video title (optional)"><input value={block.title} maxLength={300} placeholder="What is this video about?" onChange={event=>onChange({...block,title:event.target.value})}/></AdminField>
      <AdminField label="Caption (optional)"><input value={block.caption} maxLength={1000} placeholder="Shown below the video inside the card" onChange={event=>onChange({...block,caption:event.target.value})}/></AdminField>
    </div>
    <p className={b.hint}>The article page embeds the video with a title and link - the reader never leaves the article to find the video.</p>
  </div>;
}

