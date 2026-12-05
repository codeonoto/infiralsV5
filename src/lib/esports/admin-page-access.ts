import "server-only";
import { studioRoles } from "./studio-permissions.mjs";
import { cache } from "react";
import { notFound } from "next/navigation";
import { studioActor,studioRepository,studioMemberLabels,type StudioAccess } from "./studio-server";

export type AdminIdentity={actor:string;role:NonNullable<StudioAccess["role"]>;gameIds:string[]};

/** Layouts and the overview need permission metadata, never all Studio drafts. */
export const requireAdminIdentity=cache(async():Promise<AdminIdentity>=>{
  if(process.env.NODE_ENV!=="development"&&process.env.ESPORTS_STUDIO_ENABLED!=="true")notFound();
  try{
    const actor=await studioActor(),repo=studioRepository();
    if(!actor||!repo)notFound();
    const access=await repo.authorization(actor);
    if(!studioRoles.includes(access.role)&&access.role!=="editor")notFound();
    return {actor,role:access.role as AdminIdentity["role"],gameIds:access.gameIds??[]};
  }catch{notFound();}
});

/** Request-local only. Pages also call this because layouts do not guard every navigation. */
export const requireAdminPageAccess=cache(async(omitSharedArchives=false):Promise<StudioAccess>=>{
  const identity=await requireAdminIdentity(),repo=studioRepository();
  if(!repo)notFound();
  try{
    const access=await repo.read(identity.actor,{omitSharedArchives});
    return {state:"ready",...access,members:await studioMemberLabels(access.members)} as StudioAccess;
  }catch{notFound();}
});
