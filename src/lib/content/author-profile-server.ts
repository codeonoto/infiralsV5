import "server-only";
import {publicWorkspace} from "./published-workspace";
import {findSavedAuthor,publicAuthorProfiles} from "./author-profile";
import {authorLabel} from "../admin/article-editor-model";

export async function readPublicAuthors(names:string[]){
  // Author changes share the same durable directory as article publications.
  const authors=(await publicWorkspace()).authors??[];
  return {names:names.map(name=>{const author=findSavedAuthor(name,authors);return author?authorLabel(author):name;}),profiles:publicAuthorProfiles(names,authors)};
}
