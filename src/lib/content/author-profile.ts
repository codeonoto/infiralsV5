import {authorLabel,type EditorAuthor} from "../admin/article-editor-model";

export type PublicAuthorProfile={name:string;gamertag:string;title:string;bio:string;photo:EditorAuthor["photo"]};
export function findSavedAuthor(name:string,authors:EditorAuthor[]){
  return authors.find(author=>author.sourceName===name||authorLabel(author)===name||author.aliases?.includes(name));
}
/** Only explicitly saved profiles override an existing public byline. */
export function publicAuthorProfiles(names:string[],authors:EditorAuthor[]):PublicAuthorProfile[]{
  return names.flatMap(name=>{const author=findSavedAuthor(name,authors);return author?[{name:author.name,gamertag:author.gamertag,title:author.title.trim(),bio:author.bio.trim(),photo:author.photo}]:[];});
}
