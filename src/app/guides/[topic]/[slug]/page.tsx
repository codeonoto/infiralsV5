import { articleMetadata, articlePage } from "@/lib/content/routes";
import { publicContent } from "@/lib/content/registry";
export const dynamic = "force-dynamic";
export const dynamicParams = true;
export function generateStaticParams() { return publicContent.list("guide").map(a => ({ topic: a.topic, slug: a.path.split("/").at(-1)! })); }
type Props = { params: Promise<{ topic: string; slug: string }> };
export async function generateMetadata({ params }: Props) { const { topic, slug } = await params; return articleMetadata("guide", topic, slug); }
export default async function Page({ params }: Props) { const { topic, slug } = await params; return articlePage("guide", topic, slug); }
