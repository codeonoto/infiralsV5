-- Additive owner-authorized cleanup safety and minimal NOLOGIN role.
-- Keep release/maintenance OFF; no cleanup, pruning, backfill or deployment.
BEGIN;
CREATE ROLE member_profile_maintenance NOLOGIN NOINHERIT NOSUPERUSER NOBYPASSRLS;
GRANT USAGE ON SCHEMA member_profile TO member_profile_maintenance;
GRANT SELECT (enabled,maintenance_enabled,cleanup_batch) ON member_profile.release_settings TO member_profile_maintenance;
CREATE POLICY maintenance_settings_read ON member_profile.release_settings FOR SELECT TO member_profile_maintenance USING(singleton);

CREATE OR REPLACE FUNCTION member_profile.operator_cleanup_candidates() RETURNS TABLE(id uuid)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE b member_profile.release_settings;
BEGIN
  SELECT * INTO b FROM member_profile.release_settings WHERE singleton;
  IF NOT b.maintenance_enabled OR b.cleanup_batch IS NULL THEN
    RAISE EXCEPTION 'LIMITS_UNCONFIGURED' USING errcode='55000';
  END IF;
  RETURN QUERY SELECT a.id FROM member_profile.assets a WHERE a.status<>'deleted'
    AND coalesce(a.cleanup_after,a.expires_at)<=now()
    AND NOT EXISTS(SELECT 1 FROM member_profile.attachments t WHERE t.asset_id=a.id)
    ORDER BY (a.status='delete_pending') DESC,a.cleanup_after NULLS LAST,a.staged_at LIMIT b.cleanup_batch;
END $$;

CREATE OR REPLACE FUNCTION member_profile.operator_claim_cleanup(aid uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid; a member_profile.assets;
BEGIN
  IF NOT coalesce((SELECT maintenance_enabled FROM member_profile.release_settings WHERE singleton),false) THEN
    RAISE EXCEPTION 'UNAVAILABLE' USING errcode='42501';
  END IF;
  SELECT owner_id INTO u FROM member_profile.assets WHERE id=aid;
  IF u IS NULL THEN RETURN NULL; END IF;
  PERFORM 1 FROM public.account_profiles WHERE user_id=u FOR UPDATE;
  SELECT * INTO a FROM member_profile.assets WHERE id=aid FOR UPDATE;
  IF a.status='deleted' OR EXISTS(SELECT 1 FROM member_profile.attachments WHERE asset_id=aid)
     OR coalesce(a.cleanup_after,a.expires_at)>now() THEN RETURN NULL; END IF;
  UPDATE member_profile.assets SET status='delete_pending' WHERE id=aid;
  RETURN a.storage_key;
END $$;

-- Existing ack function/owner locking and permissions retained; no physical API call.
CREATE OR REPLACE FUNCTION member_profile.claim_cleanup(aid uuid,k uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=member_profile.require_member(); a member_profile.assets;
  body jsonb:=jsonb_build_object('assetId',aid); r jsonb;
BEGIN
  PERFORM member_profile.lock_member(u);
  r:=member_profile.receipt(u,k,'cleanup',body); IF r IS NOT NULL THEN RETURN r; END IF;
  SELECT * INTO a FROM member_profile.assets WHERE id=aid AND owner_id=u FOR UPDATE;
  IF NOT FOUND OR a.status='deleted' OR EXISTS(SELECT 1 FROM member_profile.attachments WHERE asset_id=aid)
     OR coalesce(a.cleanup_after,a.expires_at)>now() THEN
    RAISE EXCEPTION 'FORBIDDEN' USING errcode='42501';
  END IF;
  UPDATE member_profile.assets SET status='delete_pending' WHERE id=aid;
  RETURN member_profile.finish(u,k,'cleanup',body,jsonb_build_object('assetId',aid,'status','delete_pending'));
END $$;
REVOKE ALL ON FUNCTION member_profile.operator_cleanup_candidates(),member_profile.operator_claim_cleanup(uuid) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION member_profile.operator_cleanup_candidates(),member_profile.operator_claim_cleanup(uuid),member_profile.operator_ack_cleanup(uuid) TO member_profile_maintenance;
-- NO LOGIN, role membership, storage permission, schedule or retention choice added.

-- Enforce the maintenance hold even for a directly callable operator acknowledgement.
CREATE OR REPLACE FUNCTION member_profile.operator_ack_cleanup(aid uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid;
BEGIN
  IF NOT coalesce((SELECT maintenance_enabled FROM member_profile.release_settings WHERE singleton),false) THEN
    RAISE EXCEPTION 'UNAVAILABLE' USING errcode='42501';
  END IF;
  SELECT owner_id INTO u FROM member_profile.assets WHERE id=aid;
  IF u IS NULL THEN RETURN false; END IF;
  PERFORM 1 FROM public.account_profiles WHERE user_id=u FOR UPDATE;
  IF EXISTS(SELECT 1 FROM member_profile.attachments WHERE asset_id=aid) THEN RETURN false; END IF;
  UPDATE member_profile.assets SET status='deleted' WHERE id=aid AND status='delete_pending';
  RETURN found;
END $$;
COMMIT;
