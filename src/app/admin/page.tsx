import { redirect } from "next/navigation";
import { requireAdminPageAccess } from "@/lib/esports/admin-page-access";
export default async function AdminPage(){
  await requireAdminPageAccess();
  redirect("/admin/esports");
}
