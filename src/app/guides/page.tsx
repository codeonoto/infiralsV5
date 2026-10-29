import { indexMetadata, indexPage } from "@/lib/content/routes";
export const dynamic = "force-dynamic";
export function generateMetadata() { return indexMetadata("guide"); }
export default function Page() { return indexPage("guide"); }
