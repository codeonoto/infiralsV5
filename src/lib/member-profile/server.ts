import "server-only";
import { searchGames } from "./game-search";
import {enrichGameArtwork} from "./game-artwork.mjs";
import {checkGameCategories} from "./category-check.mjs";
import { createSteamLibrary } from "./steam-library.mjs";
import { profileGameCatalog } from "@/components/account/profile-design/profile-games-model";
import { profileDatabaseTLS } from "./database-tls.mjs";
import { createClient as createStorageClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { Repository } from "./repository.mjs";
import { Media } from "./media.mjs";
import { DiskProfileStorage } from "./disk-storage.mjs";
import { ProfileApi, testModeration } from "./api.mjs";
import { createModeration } from "./moderation.mjs";
import { json } from "./errors.mjs";
import { mediaDeliveryAllowed } from "./media-policy.mjs";
import { AccountDeletionService } from "@/lib/accounts/account-deletion.mjs";
import { AccountEmailDelivery } from "@/lib/accounts/account-email-delivery.mjs";
import { startAccountDeletionWorker } from "@/lib/accounts/account-deletion-worker";
import {localProductionProfile} from "./local-production-api";

let api: ProfileApi | undefined;
function boundary() {
  if (api) return api;
  const enabled = process.env.MEMBER_PROFILE_ENABLED === "true";
  const database = process.env.MEMBER_PROFILE_DATABASE_URL;
  const authURL = process.env.MEMBER_PROFILE_AUTH_URL;
  const anonKey = process.env.MEMBER_PROFILE_AUTH_KEY;
  const secret = process.env.MEMBER_PROFILE_STORAGE_KEY;
  const origin = process.env.MEMBER_PROFILE_ORIGIN;
  const isolated = process.env.MEMBER_PROFILE_ISOLATED_TEST === "yes"
    && [database, authURL, origin].every(value => {
      try { return ["localhost", "127.0.0.1", "[::1]"].includes(new URL(value!).hostname); }
      catch { return false; }
    });
  let repository = null;
  if (enabled && database) {
    try {
      const url = new URL(database);
      if (["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) repository = new Repository(database);
      else if (url.hostname.endsWith(".pooler.supabase.com") && url.username === "member_profile_adapter.uvyolagblkpfmagfxskg") {
        // Every repository operation scopes role/JWT state inside its transaction.
        // Transaction pooling prevents serverless instances exhausting session slots.
        url.port = "6543";
        for (const key of ["sslmode", "sslcert", "sslkey", "sslrootcert"]) url.searchParams.delete(key);
        repository = new Repository(url.toString(), profileDatabaseTLS());
      }
    } catch { /* Configuration failure becomes the existing bounded 503. */ }
  }
  const storage = enabled && process.env.MEMBER_PROFILE_STORAGE_BACKEND === "disk"
    ? new DiskProfileStorage(process.env.MEMBER_PROFILE_MEDIA_ROOT)
    : enabled && secret && authURL ? createStorageClient(authURL, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).storage.from("profile-media") : null;
  // Live uploads stay unavailable until an approved policy and moderation adapter exist.
  const moderate = isolated ? testModeration(process.env.MEMBER_PROFILE_TEST_MODERATION)
    : createModeration(process.env.OPENAI_API_KEY, process.env.MEMBER_PROFILE_MODERATION_POLICY);
  // Production media also waits for reviewed egress/retention limits; no unbounded delivery.
  api = new ProfileApi(repository, new Media(repository, storage, moderate, mediaDeliveryAllowed(isolated, process.env.MEMBER_PROFILE_MEDIA_ENABLED)), { enabled, authURL, anonKey, origin, searchGames, gameCategories:(games:typeof profileGameCatalog)=>checkGameCategories(games,{key:process.env.RAWG_API_KEY}), gameArtwork:(games:typeof profileGameCatalog)=>enrichGameArtwork(games,{key:process.env.STEAMGRIDDB_API_KEY}), steamLibrary:createSteamLibrary({catalog:profileGameCatalog}) });
  return api;
}

export async function profileRequest(request: Request, path: string) {
  if (process.env.MEMBER_PROFILE_ENABLED !== "true" || !process.env.MEMBER_PROFILE_AUTH_URL || !process.env.MEMBER_PROFILE_AUTH_KEY) return boundary().handle(request, path, null);
  let token = null;
  if (!request.headers.has("authorization") && request.headers.has("cookie") && process.env.MEMBER_PROFILE_ENABLED === "true") {
    try {
      const store = await cookies();
      const client = createServerClient(process.env.MEMBER_PROFILE_AUTH_URL!, process.env.MEMBER_PROFILE_AUTH_KEY!, {
        cookies: { getAll: () => store.getAll(), setAll: values => { try { values.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* Pages refresh through the session proxy. */ } } },
      });
      // Session storage is transport only; ProfileApi verifies it with Auth getUser.
      const result = await client.auth.getSession();
      if (result.error) return json({ error: { code: "SERVICE_UNAVAILABLE", message: "Session service unavailable." } }, 503);
      token = result.data.session?.access_token ?? null;
    } catch { return json({ error: { code: "SERVICE_UNAVAILABLE", message: "Session service unavailable." } }, 503); }
  }
  const production=await localProductionProfile(request,path,token);
  return production??boundary().handle(request, path, token);
}

let deletionService:AccountDeletionService|undefined;
export function accountDeletions() {
 if(deletionService){startAccountDeletionWorker(deletionService,()=>deletionService!.repository.pruneNotifications());return deletionService;}
 const repository=boundary().repository;
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,secret=process.env.SUPABASE_SECRET_KEY;
 if(!repository||!url||!secret||process.env.MEMBER_PROFILE_AUTH_URL!==url)throw new Error("SERVICE_UNAVAILABLE");
 const admin=createStorageClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>fetch(input,{...init,signal:AbortSignal.timeout(15000)})}});
 const emailDelivery=process.env.ACCOUNT_EMAIL_OUTBOX_ENABLED==="true"?new AccountEmailDelivery(repository):null;
 deletionService=new AccountDeletionService(repository,admin,emailDelivery,boundary().media.storage);
 startAccountDeletionWorker(deletionService,()=>repository.pruneNotifications());
 return deletionService;
}
