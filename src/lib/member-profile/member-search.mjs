import 'server-only';
import {ProfileError} from './errors.mjs';
import {defaultProfileAvatar} from '../profile-avatar.mjs';

export function memberSearchInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some(key => !['query','page'].includes(key))) throw new ProfileError('INVALID_REQUEST');
  const query = typeof input.query === 'string' ? input.query.trim().replace(/^@/,'').toLowerCase() : '';
  const page = input.page ?? 0;
  if (!/^[a-z0-9][a-z0-9_]{1,23}$/.test(query) || !Number.isSafeInteger(page) || page < 0 || page > 1000) throw new ProfileError('FIELD_INVALID');
  return {query,page};
}

export async function searchMembers(repository, subject, query, page) {
  return repository.transaction(subject,'service_role',async db => {
    await repository.member(db);
    // Reuse the public visibility projection, including both directions of blocking.
    // Return only public usernames; account rows and private fields never leave the server.
    const {rows} = await db.query(`select a.username,a.user_id,public.get_member_overview(a.username)->>'avatarURL' as "avatarURL" from public.account_profiles a
      where a.user_id<>$1 and starts_with(a.username,$2)
      and not exists(select 1 from member_profile.relationships r where r.status='accepted'
        and ((r.low_id=$1 and r.high_id=a.user_id) or (r.high_id=$1 and r.low_id=a.user_id)))
      and public.get_member_overview(a.username) is not null
      order by a.username limit 7 offset $3`,[subject,query,page*6]);
    return {users:rows.slice(0,6).map(row=>({username:row.username,avatarURL:row.avatarURL||defaultProfileAvatar(row.user_id)})),hasMore:rows.length>6};
  });
}
