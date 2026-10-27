import type { ReactNode } from "react";
import { requireAdminPageAccess } from "@/lib/esports/admin-page-access";

export default async function AdminLayout({children}:{children:ReactNode}){
  await requireAdminPageAccess();
  return children;
}
