-- Tables remain inaccessible directly, even if a table grant is added by mistake.
-- The restricted application login can use only the two private-schema functions.
begin;
create policy deny_direct_feedback_votes on content_feedback.votes
  as restrictive for all to public using (false) with check (false);
create policy deny_direct_feedback_limits on content_feedback.write_limits
  as restrictive for all to public using (false) with check (false);
commit;
