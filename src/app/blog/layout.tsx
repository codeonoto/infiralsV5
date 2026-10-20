import type { ReactNode } from "react";
import { BlogMotionProvider } from "@/components/blog/blog-ui-motion";

export default function BlogLayout({ children }: { children: ReactNode }) {
  return <BlogMotionProvider>{children}</BlogMotionProvider>;
}
