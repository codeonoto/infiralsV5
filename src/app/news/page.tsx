import { indexMetadata, indexPage, type ContentSearchQuery } from "@/lib/content/routes";
export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<ContentSearchQuery> };
export async function generateMetadata({ searchParams }: Props) { return indexMetadata("news", undefined, await searchParams); }
export default async function Page({ searchParams }: Props) { return indexPage("news", undefined, await searchParams); }
