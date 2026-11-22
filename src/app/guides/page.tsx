import { indexMetadata, indexPage, type ContentSearchQuery } from "@/lib/content/routes";
export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<ContentSearchQuery> };
export async function generateMetadata({ searchParams }: Props) { return indexMetadata("guide", undefined, await searchParams); }
export default async function Page({ searchParams }: Props) { return indexPage("guide", undefined, await searchParams); }
