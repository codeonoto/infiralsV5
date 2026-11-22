import { indexMetadata, indexPage, type ContentSearchQuery } from "@/lib/content/routes";
import { publicContent } from "@/lib/content/registry";
import { contentTopics } from "@/lib/content/types";
export const dynamic = "force-dynamic";
export const dynamicParams = true;
export function generateStaticParams() { return contentTopics.filter(topic => publicContent.list("guide", topic).length).map(topic => ({ topic })); }
type Props = { params: Promise<{ topic: string }>; searchParams: Promise<ContentSearchQuery> };
export async function generateMetadata({ params, searchParams }: Props) { return indexMetadata("guide", (await params).topic, await searchParams); }
export default async function Page({ params, searchParams }: Props) { return indexPage("guide", (await params).topic, await searchParams); }
