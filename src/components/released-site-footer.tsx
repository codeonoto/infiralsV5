"use client";
import type { ComponentProps } from "react";
import { usePathname } from "next/navigation";
import { SiteFooter } from "./site-footer";
import { isEsportsWorkspacePath } from "@/lib/esports/shell";

export function ReleasedSiteFooter(props: NonNullable<ComponentProps<typeof SiteFooter>>) {
  const pathname = usePathname();
  if (isEsportsWorkspacePath(pathname)) return null;
  return <SiteFooter {...props} />;
}
