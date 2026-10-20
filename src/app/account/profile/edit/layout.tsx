import type { ReactNode } from "react";
import { ProfileLoadingBoundary } from "@/components/account/profile-design/profile-loading-boundary";
import { cardFont } from "./profile-font";

export default function ProfileEditLayout({ children }: { children: ReactNode }) {
  return <ProfileLoadingBoundary cardFontClassName={cardFont.variable}>{children}</ProfileLoadingBoundary>;
}
