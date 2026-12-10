-- Lab only. Deploy separately only when explicitly approved. No traveler identifiers or search payloads are stored.
BEGIN;
CREATE SCHEMA IF NOT EXISTS evasion_internal;
CREATE TABLE IF NOT EXISTS evasion_internal.liteapi_live_quota (
  singleton boolean PRIMARY KEY CHECK (singleton),
  month_utc date NOT NULL,
  calls integer NOT NULL CHECK (calls BETWEEN 0 AND 1000000)
);
ALTER TABLE evasion_internal.liteapi_live_quota ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON evasion_internal.liteapi_live_quota FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.evasion_reserve_liteapi_live_calls(p_calls integer, p_monthly_limit integer)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
DECLARE
  bucket date := pg_catalog.date_trunc('month', pg_catalog.clock_timestamp() AT TIME ZONE 'UTC')::date;
  accepted boolean;
BEGIN
  IF p_calls IS NULL OR p_monthly_limit IS NULL OR p_calls NOT BETWEEN 1 AND 12
     OR p_monthly_limit NOT BETWEEN p_calls AND 1000000 THEN
    RETURN false;
  END IF;
  INSERT INTO evasion_internal.liteapi_live_quota AS quota (singleton, month_utc, calls)
  VALUES (true, bucket, p_calls)
  ON CONFLICT (singleton) DO UPDATE
    SET month_utc = EXCLUDED.month_utc,
        calls = CASE WHEN quota.month_utc < EXCLUDED.month_utc THEN EXCLUDED.calls
                     ELSE quota.calls + EXCLUDED.calls END
    WHERE quota.month_utc < EXCLUDED.month_utc
       OR (quota.month_utc = EXCLUDED.month_utc AND quota.calls + EXCLUDED.calls <= p_monthly_limit)
  RETURNING true INTO accepted;
  RETURN COALESCE(accepted, false);
END;
$function$;
REVOKE ALL ON FUNCTION public.evasion_reserve_liteapi_live_calls(integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.evasion_reserve_liteapi_live_calls(integer, integer) TO service_role;
COMMIT;
