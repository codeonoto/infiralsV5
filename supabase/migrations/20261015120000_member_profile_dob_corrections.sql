begin;

-- Initial DOB entry is free; two later corrections are allowed per profile.
alter table member_profile.content add column if not exists dob_changes smallint not null default 0 check (dob_changes between 0 and 2);

create or replace function member_profile.enforce_dob_corrections() returns trigger
language plpgsql set search_path='' as $$
begin
  if tg_op='INSERT' then
    new.dob_changes:=0;
  elsif new.data->>'dob' is distinct from old.data->>'dob' then
    if old.dob_changes>=2 then raise exception 'DOB_CHANGE_LIMIT_REACHED' using errcode='22023'; end if;
    new.dob_changes:=old.dob_changes+1;
  else
    new.dob_changes:=old.dob_changes;
  end if;
  return new;
end $$;
revoke all on function member_profile.enforce_dob_corrections() from public,anon,authenticated;
drop trigger if exists enforce_dob_corrections on member_profile.content;
create trigger enforce_dob_corrections before insert or update on member_profile.content
for each row execute function member_profile.enforce_dob_corrections();

-- Preserve the existing locked, revision-checked and idempotent save function.
do $$
declare definition text;
  old_guard text := 'if exists(select 1 from member_profile.content where owner_id=u and data->>''dob''<>p->>''dob'') then raise exception ''DOB_IMMUTABLE'' using errcode=''22023''; end if;';
begin
  definition:=pg_get_functiondef('member_profile.save_profile(jsonb,bigint,uuid)'::regprocedure);
  if strpos(definition,old_guard)=0 then
    if strpos(definition,'DOB corrections are counted atomically by enforce_dob_corrections.')>0 then return; end if;
    raise exception 'DOB_POLICY_SOURCE_MISMATCH';
  end if;
  execute replace(definition,old_guard,'-- DOB corrections are counted atomically by enforce_dob_corrections.');
end $$;

commit;
