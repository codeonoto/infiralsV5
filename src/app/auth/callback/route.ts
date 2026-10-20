import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { accountsEnabled } from "@/lib/accounts";
import { profileReturnPath } from "@/lib/accounts/return-path";

export async function GET(request: NextRequest) {
  // Preserve the browser origin when Next's internal runtime URL uses localhost.
  // Ignore forwarded-host overrides, as in the account/sign-in handlers.
  const origin = `${request.nextUrl.protocol}//${request.headers.get("host")}`;
  const code = request.nextUrl.searchParams.get("code");
  if (accountsEnabled() && code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const response = NextResponse.redirect(new URL(profileReturnPath(request.nextUrl.searchParams.get("returnTo")), origin));
      response.headers.set("Cache-Control", "private, no-store");
      response.headers.set("Referrer-Policy", "no-referrer");
      return response;
    }
  }
  return NextResponse.redirect(new URL("/auth?error=callback", origin));
}
