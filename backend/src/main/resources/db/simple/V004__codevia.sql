ALTER TABLE app_v2.profiles
 ADD COLUMN city text NOT NULL DEFAULT '',
 ADD COLUMN specialty text NOT NULL DEFAULT '',
 ADD COLUMN experience text NOT NULL DEFAULT '',
 ADD COLUMN goal text NOT NULL DEFAULT '',
 ADD COLUMN weekly integer CHECK (weekly BETWEEN 1 AND 50),
 ADD COLUMN portfolio text NOT NULL DEFAULT '',
 ADD COLUMN github text NOT NULL DEFAULT '',
 ADD COLUMN setup_draft text;
CREATE TABLE app_v2.recovery (
 account_id uuid PRIMARY KEY REFERENCES app_v2.accounts(id) ON DELETE CASCADE,
 digest text UNIQUE NOT NULL, expires_at timestamptz NOT NULL
);
GRANT SELECT,INSERT,UPDATE,DELETE ON app_v2.recovery TO ratvion_app;
