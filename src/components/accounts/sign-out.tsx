"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
export function SignOut({ className = "accounts-submit" }: { className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return <><button className={className} type="button" disabled={busy} onClick={async () => {
    setBusy(true); setError("");
    try {
      const { error: authError } = await createClient().auth.signOut({ scope: "local" });
      if (authError) { setError("Couldn’t sign out. Please try again."); setBusy(false); }
      else { router.replace("/auth"); router.refresh(); }
    } catch { setError("Connection interrupted. Please try again."); setBusy(false); }
  }}>{busy ? "Signing out…" : "Sign out"}</button>{error && <p role="alert">{error}</p>}</>;
}
