import "server-only";
import {profileGameCatalog} from "@/components/account/profile-design/profile-games-model";
import {createGameSearch} from "./game-search-service.mjs";
import {createPopularGames} from "./popular-games.mjs";
const popularGames=createPopularGames({catalog:profileGameCatalog});
let cachedSearch: ReturnType<typeof createGameSearch> | undefined;
let configuredKeys = "";
export async function searchGames(query:string,category="all",collection="all",page=1) {
  const keys = `${process.env.RAWG_API_KEY??""}:${process.env.STEAMGRIDDB_API_KEY??""}`;
  if(!cachedSearch||keys!==configuredKeys){cachedSearch=createGameSearch({key:process.env.RAWG_API_KEY,iconKey:process.env.STEAMGRIDDB_API_KEY,catalog:profileGameCatalog,bootstrap:true,popularGames});configuredKeys=keys;}
  return cachedSearch(query,category,collection,page);
}
