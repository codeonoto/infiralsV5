/* eslint-disable @next/next/no-img-element -- Author uploads support local data URLs and saved framing. */
import Link from "next/link";
import {authorProfilePath,type PublicAuthorProfile} from "@/lib/content/author-profile";
import {framingStyle} from "@/lib/admin/article-editor-model";
import s from "./author-details.module.css";

export function AuthorDetails({profiles=[]}:{profiles?:PublicAuthorProfile[]}){
  const visible=profiles.filter(author=>author.username||author.title||author.bio||author.photo);
  if(!visible.length)return null;
  return <aside className={s.authors} aria-label="About the author">{visible.map(author=><div key={`${author.name}:${author.gamertag}`} className={s.author}>{author.photo&&<span className={s.photo}><img src={author.photo.src} alt={author.photo.alt||author.name} style={framingStyle(author.photo,"card")}/></span>}<div><strong>{authorProfilePath(author.name,[author])?<Link href={authorProfilePath(author.name,[author])!}>{author.name}{author.gamertag&&<span> · {author.gamertag}</span>}</Link>:<>{author.name}{author.gamertag&&<span> · {author.gamertag}</span>}</>}</strong>{author.title&&<span className={s.title}>{author.title}</span>}{author.bio&&<p>{author.bio}</p>}</div></div>)}</aside>;
}
