import { indexMetadata, indexPage, type ContentSearchQuery } from "@/lib/content/routes";
import { publicContent } from "@/lib/content/registry";
import { contentTopics } from "@/lib/content/types";
export const dynamic = "force-dynamic";
export const dynamicParams = true;
export function generateStaticParams() { return contentTopics.filter(desk => publicContent.list("news", desk).length).map(desk => ({ desk })); }
type Props = { params: Promise<{ desk: string }>; searchParams: Promise<ContentSearchQuery> };
export async function generateMetadata({ params, searchParams }: Props) { return indexMetadata("news", (await params).desk, await searchParams); }
export default async function Page({ params, searchParams }: Props) { return indexPage("news", (await params).desk, await searchParams); }
