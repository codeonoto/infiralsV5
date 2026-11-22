import "server-only";
import {createClient} from "@/lib/supabase/server";
import {guardianIdentityActive} from "@/lib/accounts/guardian-registration";

/** Identity comes from Auth, never from a caller-selected voter cookie. */
export async function accountSessionUserId(): Promise<string | null> {
  try {
    const client = await createClient();
    const {data: {user}, error} = await client.auth.getUser();
    if (error || !user) return null;
    if (!await guardianIdentityActive(client)) return null;
    return user.id;
  } catch {
    return null;
  }
}

export async function hasAccountSession() {
  return Boolean(await accountSessionUserId());
}
