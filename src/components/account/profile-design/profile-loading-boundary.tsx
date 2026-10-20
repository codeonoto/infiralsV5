"use client";

import { createContext, useContext, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { ProfileWorkspaceLoading } from "./profile-workspace-loading";

const ProfileLoadingContext = createContext<Dispatch<SetStateAction<boolean>> | null>(null);
export const useProfileLoadingBoundary = () => useContext(ProfileLoadingContext);

export function ProfileLoadingBoundary({ children, cardFontClassName }: { children: ReactNode; cardFontClassName: string }) {
  const [pending, setPending] = useState(true);
  return <ProfileLoadingContext.Provider value={setPending}>
    {children}
    {pending && <ProfileWorkspaceLoading cardFontClassName={cardFontClassName} overlay />}
  </ProfileLoadingContext.Provider>;
}
