"use client";

import { useEffect } from "react";
import { useProfileLoadingBoundary } from "@/components/account/profile-design/profile-loading-boundary";
import page from "@/components/ui/page-design.module.css";

export default function ProfileEditError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const setLoading = useProfileLoadingBoundary();
  useEffect(() => { setLoading?.(false); }, [error, setLoading]);
  return <main id="main" className={page.page}><section className={page.card} role="alert"><h1>Profile unavailable</h1><p>Your profile could not be loaded. Please try again.</p><button onClick={() => { setLoading?.(true); retry(); }}>Try again</button></section></main>;
}
