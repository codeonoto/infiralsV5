import { articleMetadata, articlePage } from "@/lib/content/routes";
import { publicContent } from "@/lib/content/registry";
export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() { return publicContent.list("news").map(a => ({ desk: a.topic, slug: a.path.split("/").at(-1)! })); }
type Props = { params: Promise<{ desk: string; slug: string }> };
export async function generateMetadata({ params }: Props) { const { desk, slug } = await params; return articleMetadata("news", desk, slug); }
export default async function Page({ params }: Props) { const { desk, slug } = await params; return articlePage("news", desk, slug); }
