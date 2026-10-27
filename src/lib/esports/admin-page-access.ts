import "server-only";
import { studioRoles } from "./studio-permissions.mjs";
import { cache } from "react";
import { notFound } from "next/navigation";
import { studioAccess,type StudioAccess } from "./studio-server";

/** Request-local only. Pages also call this because layouts do not guard every navigation. */
export const requireAdminPageAccess=cache(async():Promise<StudioAccess>=>{
  if(process.env.NODE_ENV!=="development"&&process.env.ESPORTS_STUDIO_ENABLED!=="true")notFound();
  let access:StudioAccess;
  try{access=await studioAccess();}catch{notFound();}
  if(access.state!=="ready"||(!studioRoles.includes(access.role??"")&&access.role!=="editor"))notFound();
  return access;
});
