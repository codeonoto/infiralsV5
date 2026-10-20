import {profileShareImageId} from "@/lib/member-profile/share-image-version.mjs";
import type {Metadata} from "next";
import {Suspense} from "react";
import {notFound} from "next/navigation";
import {Poppins} from "next/font/google";
import {publicPage} from "@/lib/member-profile/public-page";
import {PersistentProfileVisitor,VisitorUnavailable} from "@/components/account/profile-design/persistent-profile-visitor";
import {ProfileVisitorLoading} from "@/components/account/profile-design/profile-visitor-loading";
const cardFont=Poppins({ preload: false,subsets:["latin"],weight:["400","500","600","700"],variable:"--font-profile-card",display:"swap"});
export const dynamic="force-dynamic";
type Props={params:Promise<{username:string}>};
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {username}=await params;
 if(!/^[a-z0-9][a-z0-9_]{2,23}$/.test(username))return {title:"Member profile",robots:{index:false,follow:false},openGraph:null,twitter:null};
 const {value}=await publicPage(username);
 if(!value)return {title:"Member profile",robots:{index:false,follow:false,noarchive:true},openGraph:null,twitter:null};
 const title=`${value.displayName} (@${value.username}) | INFIRALS`;
 const description=value.bio.trim().replace(/\s+/g," ").slice(0,180)||`Explore ${value.displayName}'s games, favorites and connected profiles on INFIRALS.`;
 return {title:{absolute:title},description,robots:{index:false,follow:false,noarchive:true},alternates:{canonical:`https://infirals.in/u/${value.username}`},openGraph:{title,description,type:"profile",url:`https://infirals.in/u/${value.username}`,siteName:"INFIRALS",images:[{url:`/u/${value.username}/opengraph-image/${profileShareImageId()}`,width:600,height:600,alt:`${value.displayName}'s INFIRALS profile`}]},twitter:{card:"summary",title,description,images:[`/u/${value.username}/opengraph-image/${profileShareImageId()}`]}};
}
async function VisitorContent({username}:{username:string}){
 const {status,value,isOwnProfile}=await publicPage(username);
 if([400,404].includes(status))notFound();
 if(!value)return <VisitorUnavailable fontClass={cardFont.variable} service/>;
 return <PersistentProfileVisitor key={value.username} value={value} relationship={isOwnProfile ? {state:"self"} : null} fontClass={cardFont.variable}/>;
}
export default async function VisitorPage({params}:Props){const {username}=await params;if(!/^[a-z0-9][a-z0-9_]{2,23}$/.test(username))notFound();return <Suspense fallback={<ProfileVisitorLoading/>}><VisitorContent username={username}/></Suspense>;}
