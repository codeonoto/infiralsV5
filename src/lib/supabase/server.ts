import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies,headers } from "next/headers";

export async function createClient() {
  const store = await cookies();
  const agent=(await headers()).get("user-agent");
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {global:{headers:agent?{"User-Agent":agent.slice(0,512)}:{}}, cookieOptions: { sameSite: "lax", secure: process.env.NODE_ENV === "production" }, cookies: {
      getAll: () => store.getAll(),
      setAll(values) {
        try { values.forEach(({ name, value, options }) => store.set(name, value, options)); }
        catch { /* Server Components refresh through proxy. */ }
      },
    } },
  );
}
