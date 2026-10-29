import type {Metadata} from "next";
import {AdminDashboard} from "@/components/admin/admin-dashboard";
import {adminOverview} from "@/lib/admin/overview";
import type {AdminTab} from "@/lib/admin/overview";
export const metadata:Metadata={title:"Admin · INFIRALS",robots:{index:false,follow:false}};
export default async function AdminPage({searchParams}:{searchParams:Promise<{section?:string}>}){
  const [data,query]=await Promise.all([adminOverview(),searchParams]);
  const tabs:AdminTab[]=["overview","data","deployments","server","analytics","alerts","components","access"];
  const initialTab=(data.privileged||query.section==="access")&&tabs.includes(query.section as AdminTab)?query.section as AdminTab:"overview";
  return <AdminDashboard data={data} initialTab={initialTab}/>;
}
