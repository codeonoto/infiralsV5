import Link from "next/link";
import {authorProfilePath,type PublicAuthorProfile} from "@/lib/content/author-profile";

export function AuthorNames({names,profiles=[]}:{names:string[];profiles?:PublicAuthorProfile[]}){
  if(!names.length)return <>TBD</>;
  return <>{names.map((name,index)=>{const href=authorProfilePath(name,profiles);return <span key={`${index}:${name}`}>{index>0&&", "}{href?<Link href={href}>{name}</Link>:name}</span>;})}</>;
}
