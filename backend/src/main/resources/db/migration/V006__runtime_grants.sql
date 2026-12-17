-- Fresh local Compose initializes ratvion_app. Existing installs must provision this role first.
DO $$
DECLARE s text;
BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='ratvion_app') THEN
  FOREACH s IN ARRAY ARRAY['tenant','iam','academic','placement','audit','coding','assessment','career','support','intelligence'] LOOP
   EXECUTE format('GRANT USAGE ON SCHEMA %I TO ratvion_app',s);
   EXECUTE format('GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA %I TO ratvion_app',s);
   EXECUTE format('GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA %I TO ratvion_app',s);
  END LOOP;
  REVOKE UPDATE ON audit.events FROM ratvion_app;
 END IF;
END $$;
