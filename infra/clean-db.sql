\set ON_ERROR_STOP on
BEGIN;
SET LOCAL lock_timeout='3s';
SET LOCAL search_path=pg_catalog;
DO $guard$
DECLARE
  s record;
  removed integer := 0;
BEGIN
  IF current_database() <> 'ratvion_demo' OR current_user <> 'ratvion_demo_owner'
     OR to_regclass('app_v2.accounts') IS NULL OR to_regclass('app_v2.profiles') IS NULL
     OR to_regclass('app_v2.flyway_schema_history') IS NULL THEN
    RAISE EXCEPTION 'Not the Codevia demo database. No changes made.';
  END IF;
  FOR s IN
    SELECT n.oid,n.nspname,n.nspowner,n.nspacl
    FROM pg_namespace n
    WHERE n.nspname IN ('tenant','iam','academic','placement','audit','assessment',
      'billing','career','coding','communication','intelligence','storage','support')
    ORDER BY n.nspname
  LOOP
    IF s.nspowner <> current_user::regrole OR s.nspacl IS NOT NULL
       OR obj_description(s.oid,'pg_namespace') IS NOT NULL
       OR EXISTS (SELECT FROM pg_depend WHERE refclassid='pg_namespace'::regclass AND refobjid=s.oid)
       OR EXISTS (SELECT FROM pg_depend WHERE classid='pg_namespace'::regclass AND objid=s.oid)
       OR EXISTS (SELECT FROM pg_seclabel WHERE classoid='pg_namespace'::regclass AND objoid=s.oid)
    THEN
      RAISE NOTICE 'Kept % (objects, dependencies, ownership or metadata)',s.nspname;
      CONTINUE;
    END IF;
    BEGIN
      EXECUTE format('DROP SCHEMA %I RESTRICT',s.nspname);
      removed := removed+1;
      RAISE NOTICE 'Removed empty legacy schema %',s.nspname;
    EXCEPTION WHEN dependent_objects_still_exist THEN
      RAISE NOTICE 'Kept % (dependent objects)',s.nspname;
    END;
  END LOOP;
  RAISE NOTICE 'Empty legacy schemas removed: %',removed;
END $guard$;
COMMIT;
SELECT n.nspname AS remaining_schema,
       count(c.oid) FILTER (WHERE c.relkind IN ('r','p')) AS tables,
       count(c.oid) FILTER (WHERE c.relkind IN ('v','m')) AS views
FROM pg_namespace n LEFT JOIN pg_class c ON c.relnamespace=n.oid
WHERE n.nspname NOT LIKE 'pg_%' AND n.nspname <> 'information_schema'
GROUP BY n.nspname ORDER BY n.nspname;
