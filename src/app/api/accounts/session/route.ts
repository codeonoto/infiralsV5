import {hasAccountSession} from "@/lib/accounts/signed-in";

export const dynamic = "force-dynamic";

/** Boolean-only session probe for public interactive blocks. No account data leaves the server. */
export async function GET() {
  return Response.json(
    {signedIn: await hasAccountSession()},
    {headers: {"Cache-Control": "private, no-store", Vary: "Cookie"}},
  );
}
