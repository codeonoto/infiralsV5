import { indexMetadata, indexPage } from "@/lib/content/routes";
export const dynamic = "force-static";
export function generateMetadata() { return indexMetadata("guide"); }
export default function Page() { return indexPage("guide"); }
