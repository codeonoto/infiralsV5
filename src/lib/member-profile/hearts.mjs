import 'server-only';
import {ProfileError} from './errors.mjs';

// Only the current viewer's state leaves the server; no public heart count.
export async function profileHearts(repository, subject, username, desired) {
  return repository.transaction(subject, 'service_role', async db => {
    if (desired !== undefined) {
      await repository.member(db);
      // Serialize writes for this profile, including competing/retried requests.
      await db.query('select pg_advisory_xact_lock(731824,hashtext($1))', [username]);
    }
    const available = (await db.query('select public.get_member_overview($1) result', [username])).rows[0].result;
    if (!available) throw new ProfileError('UNAVAILABLE');
    const target = (await db.query('select user_id from public.account_profiles where username=$1', [username])).rows[0].user_id;
    const state = !subject ? 'signed-out' : subject === target ? 'self' : 'member';
    if (!subject) return {hearted:false, state};
    if (desired !== undefined) {
      if (state === 'signed-out') throw new ProfileError('SESSION_EXPIRED');
      if (desired) await db.query('insert into member_profile.profile_hearts(profile_id,viewer_id) values($1,$2) on conflict do nothing', [target, subject]);
      else await db.query('delete from member_profile.profile_hearts where profile_id=$1 and viewer_id=$2', [target, subject]);
    }
    const row = (await db.query('select exists(select 1 from member_profile.profile_hearts where profile_id=$1 and viewer_id=$2) as hearted', [target, subject])).rows[0];
    return {hearted: row.hearted, state};
  }, 'read committed');
}
