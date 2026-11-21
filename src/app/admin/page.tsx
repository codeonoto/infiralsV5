import type {Metadata} from "next";
import {redirect} from "next/navigation";
import {AdminDashboard} from "@/components/admin/admin-dashboard";
import {adminOverview} from "@/lib/admin/overview";
export const metadata:Metadata={title:"Admin · INFIRALS",robots:{index:false,follow:false}};
export default async function AdminPage({searchParams}:{searchParams:Promise<{section?:string|string[]}>}){
  if(process.env.NODE_ENV!=="development"){
    const {section}=await searchParams;
    if((Array.isArray(section)?section[0]:section)==="components")redirect("/admin");
  }
  return <AdminDashboard data={await adminOverview()}/>;
}
