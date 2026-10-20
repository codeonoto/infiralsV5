import type { Metadata } from "next";
import { searchPageMetadata } from "@/lib/metadata";
import { BlogListing } from "@/components/blog/blog-pages";
export const metadata: Metadata = searchPageMetadata("/blog");
export default function BlogPage() { return <BlogListing />; }
