-- Private bounded operations snapshot. No cleanup, user mutation or feature enable.
BEGIN;
CREATE TABLE member_profile.operations_monitor (
  singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
  observed_at timestamptz NOT NULL,
  report jsonb NOT NULL CHECK(jsonb_typeof(report)='object')
);
ALTER TABLE member_profile.operations_monitor ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON member_profile.operations_monitor FROM public,anon,authenticated,service_role;
CREATE FUNCTION member_profile.record_operations_monitor() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE b member_profile.budgets; r member_profile.release_settings;
  metrics jsonb; result jsonb; state text; candidates bigint;
BEGIN
  IF NOT pg_try_advisory_xact_lock(hashtextextended('member-profile:p7-monitor',0)) THEN
    RETURN jsonb_build_object('status','SKIPPED_BUSY');
  END IF;
  SELECT * INTO b FROM member_profile.budgets WHERE singleton;
  SELECT * INTO r FROM member_profile.release_settings WHERE singleton;
  WITH counters AS (
    SELECT kind, used FROM member_profile.release_counters
    WHERE kind IN ('private-bytes','receipt-bytes')
       OR kind='egress' AND window_start=date_trunc('month',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'
       OR kind IN ('processing','public') AND window_start=date_trunc('hour',now())
  ), values_to_check(name,used,cap) AS (
    VALUES
      ('media-charged',(SELECT coalesce(sum(reserved_bytes),0) FROM member_profile.assets WHERE status<>'deleted'),b.storage_global_bytes),
      ('media-egress-month',(SELECT coalesce(sum(used),0) FROM counters WHERE kind='egress'),r.egress_bytes_month),
      ('processing-hour',(SELECT coalesce(sum(used),0) FROM counters WHERE kind='processing'),r.processing_global_hour),
      ('public-hour',(SELECT coalesce(sum(used),0) FROM counters WHERE kind='public'),r.public_requests_hour),
      ('logical-private',(SELECT coalesce(sum(used),0) FROM counters WHERE kind='private-bytes'),r.private_data_bytes),
      ('receipt-subset',(SELECT coalesce(sum(used),0) FROM counters WHERE kind='receipt-bytes'),r.receipt_bytes),
      ('physical-database',pg_database_size(current_database()),500000000::bigint)
  ) SELECT jsonb_agg(jsonb_build_object('name',name,'used',used,'cap',cap,'state',
    CASE WHEN cap IS NULL OR cap<=0 THEN 'UNCONFIGURED' WHEN used>=cap THEN 'CAP_REACHED' ELSE 'OK' END) ORDER BY name)
    INTO metrics FROM values_to_check;
  SELECT CASE WHEN bool_or(value->>'state'='UNCONFIGURED') THEN 'BLOCKED_UNCONFIGURED'
    WHEN bool_or(value->>'state'='CAP_REACHED') THEN 'ALERT_CAP_REACHED' ELSE 'PASS' END
    INTO state FROM jsonb_array_elements(metrics);
  SELECT count(*) INTO candidates FROM member_profile.assets a
    WHERE status<>'deleted' AND NOT EXISTS(SELECT 1 FROM member_profile.attachments t WHERE t.asset_id=a.id)
      AND (expires_at<=now() OR cleanup_after IS NOT NULL);
  result:=jsonb_build_object('status',state,'releaseEnabled',r.enabled,'maintenanceEnabled',r.maintenance_enabled,
    'metrics',metrics,'cleanupCandidates',candidates,'cleanupPerformed',false,'alertDelivery','NOT_CONFIGURED',
    'meterScope','Logical profile counters and database size; not complete provider egress/Storage/CPU billing usage');
  INSERT INTO member_profile.operations_monitor(singleton,observed_at,report) VALUES(true,now(),result)
    ON CONFLICT(singleton) DO UPDATE SET observed_at=excluded.observed_at,report=excluded.report;
  RETURN result;
END $$;
REVOKE ALL ON FUNCTION member_profile.record_operations_monitor() FROM public,anon,authenticated,service_role;
COMMIT;
