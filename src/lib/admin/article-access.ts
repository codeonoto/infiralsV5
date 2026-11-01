import "server-only";
import type {AdminIdentity} from "../esports/admin-page-access";
import {managesAllGames} from "../esports/studio-permissions.mjs";
import {readArticleWorkspace} from "./article-workspace";

export async function readArticleWorkspaceFor(identity:AdminIdentity){
  if(process.env.ARTICLE_DATABASE_URL){
    const {articleRepository}=await import("./article-repository.mjs");
    return articleRepository().readFor(identity.actor);
  }
  // Contributor access requires authoritative database ownership and account bindings.
  if(!managesAllGames(identity.role))throw Error("FORBIDDEN");
  return readArticleWorkspace();
}
