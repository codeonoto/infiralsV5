/* eslint-disable @next/next/no-img-element -- Uses saved author uploads and shared crop metadata. */
import {framingStyle} from "@/lib/admin/article-editor-model";
import type {PublicAuthorProfile} from "@/lib/content/author-profile";
import {AuthorNames} from "./author-names";
import s from "./author-byline.module.css";

export function AuthorByline({names,profiles=[],className=""}:{names:string[];profiles?:PublicAuthorProfile[];className?:string}){
  const photos=profiles.filter(author=>author.photo&&names.some(name=>name===author.name||name===`${author.name} (${author.gamertag})`));
  return <div className={`${className} ${s.byline}`} data-author-photo={photos.length>0}>{photos.length>0&&<span className={s.photos} aria-hidden="true">{photos.slice(0,2).map(author=><span className={s.photo} key={`${author.name}:${author.gamertag}`}><img src={author.photo!.src} alt="" width={30} height={30} style={framingStyle(author.photo!,"card")}/></span>)}</span>}<dt>By</dt><dd><AuthorNames names={names} profiles={profiles}/></dd></div>;
}
