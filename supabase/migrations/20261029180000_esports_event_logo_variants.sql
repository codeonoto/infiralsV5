-- Optional JSON metadata; existing single-logo records remain valid.
BEGIN;
CREATE OR REPLACE FUNCTION esports_studio.valid_event_logo_variants(document jsonb)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
 SELECT document IS NULL OR NOT (document->'event' ? 'logoVariants') OR coalesce((
   jsonb_typeof(document #> '{event,logoVariants}') = 'object'
   AND jsonb_typeof(document #> '{event,logoVariants,light}') = 'string'
   AND jsonb_typeof(document #> '{event,logoVariants,dark}') = 'string'
   AND document #>> '{event,logoVariants,light}' ~ '^/[^/]'
   AND document #>> '{event,logoVariants,dark}' ~ '^/[^/]'
 ),false);
$$;
ALTER TABLE esports_studio.events ADD CONSTRAINT event_logo_variants_valid
 CHECK (esports_studio.valid_event_logo_variants(draft) AND esports_studio.valid_event_logo_variants(published)) NOT VALID;
ALTER TABLE esports_studio.events VALIDATE CONSTRAINT event_logo_variants_valid;
COMMIT;
