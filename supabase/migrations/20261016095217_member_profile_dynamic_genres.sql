begin;
set local lock_timeout='5s';
-- Catalog writes remain service-only. Accept real provider genres without a
-- frontend/schema enum mismatch when a new genre appears.
alter table member_profile.catalog drop constraint if exists catalog_category_check;
alter table member_profile.catalog add constraint catalog_category_check
  check(char_length(btrim(category)) between 1 and 80 and category !~ '[[:cntrl:]]');
commit;
