import "server-only";
import {createClient} from "@/lib/supabase/server";

/** Identity comes from Auth, never from a caller-selected voter cookie. */
export async function accountSessionUserId(): Promise<string | null> {
  try {
    const client = await createClient();
    const {data: {user}, error} = await client.auth.getUser();
    return !error && user ? user.id : null;
  } catch {
    return null;
  }
}

export async function hasAccountSession() {
  return Boolean(await accountSessionUserId());
}
