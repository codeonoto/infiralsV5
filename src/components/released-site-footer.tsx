"use client";
import type { ComponentProps } from "react";
import { usePathname } from "next/navigation";
import { SiteFooter } from "./site-footer";
import { SiteFooter as LegacySiteFooter } from "./site-footer-legacy";
import { isEsportsWorkspacePath } from "@/lib/esports/shell";

export function ReleasedSiteFooter(props: NonNullable<ComponentProps<typeof SiteFooter>>) {
  const pathname = usePathname();
  if (isEsportsWorkspacePath(pathname)) return <LegacySiteFooter profilePreview={props.profilePreview} contentNavigation={props.contentNavigation} />;
  return <SiteFooter {...props} />;
}
