import "server-only";
import {createClient} from "@/lib/supabase/server";

/** Fast cookie session check for small public interactions such as poll votes. */
export async function hasAccountSession() {
  try {
    const client = await createClient();
    const {data: {user}, error} = await client.auth.getUser();
    return !error && Boolean(user);
  } catch {
    return false;
  }
}
