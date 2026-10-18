begin;
alter table member_profile.connection_flows drop constraint connection_flows_provider_check;
alter table member_profile.connection_flows add constraint connection_flows_provider_check
  check (provider in ('youtube','discord','github','twitch','x','kick','steam','instagram'));
commit;
