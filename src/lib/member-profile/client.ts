// Browser transport. Drafts, request keys and files live in memory only.
export class ProfileClientError extends Error {
  constructor(public code: string, public retryAt?: string) { super(errorMessage(code, retryAt)); }
}
export function errorMessage(code: string, retryAt?: string) {
  const messages: Record<string, string> = {
    STEAM_NOT_CONNECTED: "Connect and verify your Steam account in Connections first.",
    STEAM_NOT_CONFIGURED: "Steam import is not configured yet.",
    STEAM_UNAVAILABLE: "Steam is unavailable right now. Try again shortly.",
    STEAM_LIBRARY_PRIVATE: "Make your Steam Game details and playtime public, then try again.",
    LIBRARY_FULL: "Your library can hold up to 200 games. Remove a game before importing more.",
    SAVE_GAMES_FIRST: "Wait for your game changes to finish saving before importing.",
    SESSION_EXPIRED: "Your session expired. Keep this page open and sign in in another tab, then retry.",
    SERVICE_UNAVAILABLE: "The profile service or its configuration is unavailable. Your draft is preserved. Retry when it is available.",
    CONFIGURATION_MISSING: "Profile editing is not configured in this environment. Your draft is preserved. Try again after configuration is available.",
    UNAVAILABLE: "Profile editing is unavailable for this account or is switched off. This is not an empty profile.",
    REVISION_CONFLICT: "Saved data changed. Nothing was overwritten. Review the latest saved version or reload it before saving again.",
    UNKNOWN_OUTCOME: "The response was interrupted. The change may have saved. Retry the same request to recover its confirmed result.",
    FIELD_INVALID: "Check the required fields, dates, links and game references. Your changes are preserved.",
    DOB_CHANGE_LIMIT_REACHED: "Your date of birth has been changed twice and is now locked. Reload to see the saved date.",
    DOB_CORRECTIONS_UNAVAILABLE: "Date of birth corrections are not enabled in the connected database yet. Your saved date and other changes are preserved.",
    INVALID_REQUEST: "The request could not be accepted. Your changes are preserved.",
    FORBIDDEN: "This action is not allowed for the current account.",
    USERNAME_TAKEN: "That username is already in use.", USERNAME_RESERVED: "That username is reserved.",
    PROVIDER_UNAVAILABLE: "Account linking is unavailable. Check the provider’s developer app setup, then try again.",
    AUTHORIZATION_EXPIRED: "This connection request expired. Connect your account again.",
    AUTHORIZATION_CANCELLED: "Account authorization was cancelled. You can try again.",
    PROVIDER_IDENTITY_MISSING: "No eligible profile was returned. For YouTube, choose an account with a YouTube channel.",
    PROFILE_REQUIRED: "Save your profile details before connecting an account.",
    CONNECTION_COLLISION: "This provider account is already connected to another member. No accounts were merged.",
    DISCORD_NOT_LINKED: "Link Discord in Account → Sign-in methods first.",
    DISCORD_USE_SIGNIN: "Manage Discord from Account → Sign-in methods so the same account works for login and your public profile.",
    REQUEST_KEY_REUSED: "This request key already belongs to another change. Reload saved data before retrying.",
    RATE_LIMITED: "Too many requests. Wait before retrying.",
    FILE_TOO_LARGE: "The image is too large. Use up to 10 MB for a photo or 15 MB for a character.",
    FILE_UNSUPPORTED: "Choose a supported static JPG, PNG or WebP image. Characters require PNG or WebP.",
    IMAGE_INVALID: "The image or crop could not be processed. Your current attachment is preserved.",
    MODERATION_REJECTED: "This image was not accepted. Your current attachment is preserved.",
    RENAME_COOLDOWN: retryAt ? `Next username change: ${new Date(retryAt).toLocaleString("en-IN", { timeZone: "Asia/Calcutta" })} (IST).` : "Username changes are limited to once every 90 days. Reload to see the deadline.",
  };
  return messages[code] ?? "This action could not be completed. Your draft is preserved.";
}
export type UploadProgress = {phase:"uploading"|"processing";loaded:number;total:number|null};
function uploadRequest<T>(path:string, method:string, body:FormData, ownerKey:string|undefined, signal:AbortSignal|undefined, progress:(value:UploadProgress)=>void):Promise<T> {
  return new Promise((resolve,reject)=>{
    const xhr=new XMLHttpRequest();
    const finish=()=>signal?.removeEventListener("abort",abort);
    const abort=()=>xhr.abort();
    xhr.open(method,"/api/member-profile"+path);xhr.timeout=30000;xhr.withCredentials=true;
    if(ownerKey)xhr.setRequestHeader("X-Profile-Owner",ownerKey);
    xhr.upload.onprogress=event=>progress({phase:"uploading",loaded:event.loaded,total:event.lengthComputable?event.total:null});
    xhr.upload.onload=()=>progress({phase:"processing",loaded:0,total:null});
    xhr.onload=()=>{finish();try{const value=JSON.parse(xhr.responseText);if(xhr.status<200||xhr.status>=300)reject(new ProfileClientError(value.error?.code??"SERVICE_UNAVAILABLE",value.error?.retryAt));else resolve(value);}catch{reject(new ProfileClientError("UNKNOWN_OUTCOME"));}};
    xhr.onerror=xhr.ontimeout=xhr.onabort=()=>{finish();reject(new ProfileClientError("UNKNOWN_OUTCOME"));};
    signal?.addEventListener("abort",abort,{once:true});
    if(signal?.aborted){finish();reject(new ProfileClientError("UNKNOWN_OUTCOME"));return;}
    progress({phase:"uploading",loaded:0,total:null});xhr.send(body);
  });
}
export async function profileFetch<T>(path = "", method = "GET", body?: object | FormData, ownerKey?: string, signal?: AbortSignal, onUploadProgress?:(value:UploadProgress)=>void): Promise<T> {
  if (body instanceof FormData && onUploadProgress) return uploadRequest<T>(path,method,body,ownerKey,signal,onUploadProgress);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch("/api/member-profile" + path, {
      method, cache: "no-store", credentials: "same-origin", signal: signal?AbortSignal.any([controller.signal,signal]):controller.signal,
      headers: { ...(body && !(body instanceof FormData) ? { "Content-Type": "application/json" } : {}), ...(ownerKey ? { "X-Profile-Owner": ownerKey } : {}) },
      ...(body ? { body: body instanceof FormData ? body : JSON.stringify(body) } : {}),
    });
    const value = await response.json();
    if (!response.ok) throw new ProfileClientError(value.error?.reason === "CONFIGURATION_MISSING" ? "CONFIGURATION_MISSING" : value.error?.code ?? "SERVICE_UNAVAILABLE", value.error?.retryAt);
    return value;
  } catch (error) {
    if (error instanceof ProfileClientError) throw error;
    throw new ProfileClientError(method === "GET" ? "SERVICE_UNAVAILABLE" : "UNKNOWN_OUTCOME");
  } finally { clearTimeout(timer); }
}
