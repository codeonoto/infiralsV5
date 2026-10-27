import type { ReactNode } from "react";
import { requireAdminPageAccess } from "@/lib/esports/admin-page-access";

// Membership and production enablement are runtime checks, never build output.
export const dynamic = "force-dynamic";

export default async function AdminLayout({children}:{children:ReactNode}){
  await requireAdminPageAccess();
  return children;
}
