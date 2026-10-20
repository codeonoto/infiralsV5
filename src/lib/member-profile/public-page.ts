import "server-only";
import {cache} from "react";
import {headers} from "next/headers";
import {profileRequest} from "./server";
import type {ProfilePreview} from "@/components/account/profile-design/profile-safe-preview";
export const publicPage = cache(async (username:string)=>{
  const request=new Request("http://localhost/api/member-profile?profilePhase=base",{headers:await headers()});
  const response=await profileRequest(request,`public/${username}`);
  return {status:response.status,isOwnProfile:response.headers.get("X-Profile-Self")==="true",value:response.ok?await response.json() as ProfilePreview:null};
});
