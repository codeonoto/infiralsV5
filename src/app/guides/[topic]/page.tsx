import { indexMetadata, indexPage } from "@/lib/content/routes";
import { publicContent } from "@/lib/content/registry";
import { contentTopics } from "@/lib/content/types";
export const dynamic = "force-dynamic";
export const dynamicParams = true;
export function generateStaticParams() { return contentTopics.filter(topic => publicContent.list("guide", topic).length).map(topic => ({ topic })); }
type Props = { params: Promise<{ topic: string }> };
export async function generateMetadata({ params }: Props) { return indexMetadata("guide", (await params).topic); }
export default async function Page({ params }: Props) { return indexPage("guide", (await params).topic); }
