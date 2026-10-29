import { indexMetadata, indexPage } from "@/lib/content/routes";
export const dynamic = "force-dynamic";
export function generateMetadata() { return indexMetadata("news"); }
export default function Page() { return indexPage("news"); }
