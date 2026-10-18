-- Owner-selected local candidate policy: required/private valid DOB, no minimum age.
-- Apply only after P7 and region migrations. No release enable or member-data update.
BEGIN;
-- The region wrapper calls this legacy P7 normalization stage. Preserve its
-- signature and all base validation while removing only its age threshold.
CREATE OR REPLACE FUNCTION member_profile.normalize_profile_before_regions(
  v jsonb, u uuid, check_refs boolean DEFAULT true
) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
  RETURN member_profile.normalize_profile_before_p7(v,u,check_refs);
END $$;
REVOKE ALL ON FUNCTION member_profile.normalize_profile_before_regions(jsonb,uuid,boolean)
  FROM public,anon,authenticated,service_role;
COMMIT;
