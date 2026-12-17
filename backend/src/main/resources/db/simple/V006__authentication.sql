ALTER TABLE app_v2.accounts
  ADD COLUMN last_login_at timestamptz,
  ADD COLUMN password_changed_at timestamptz;
ALTER TABLE app_v2.sessions ADD COLUMN created_at timestamptz;
UPDATE app_v2.sessions SET created_at = expires_at - interval '7 days';
ALTER TABLE app_v2.sessions ALTER COLUMN created_at SET DEFAULT now(), ALTER COLUMN created_at SET NOT NULL;
ALTER TABLE app_v2.recovery ADD COLUMN requested_at timestamptz;
UPDATE app_v2.recovery SET requested_at = expires_at - interval '15 minutes';
ALTER TABLE app_v2.recovery ALTER COLUMN requested_at SET DEFAULT now(), ALTER COLUMN requested_at SET NOT NULL;
CREATE INDEX sessions_by_account ON app_v2.sessions(account_id);
CREATE INDEX recovery_expiration ON app_v2.recovery(expires_at);

CREATE TABLE app_v2.auth_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 account_id uuid NOT NULL REFERENCES app_v2.accounts(id) ON DELETE CASCADE,
 event_type text NOT NULL CHECK(event_type IN ('SIGNUP','LOGIN','LOGOUT','RESET_REQUEST','PASSWORD_RESET')),
 occurred_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX auth_history ON app_v2.auth_events(account_id,occurred_at DESC,id DESC);
GRANT INSERT ON app_v2.auth_events TO ratvion_app;
GRANT USAGE ON SEQUENCE app_v2.auth_events_id_seq TO ratvion_app;

CREATE OR REPLACE VIEW app_v2.registered_users AS
 SELECT id,email,role,created_at,last_login_at,password_changed_at FROM app_v2.accounts;
CREATE VIEW app_v2.login_history AS
 SELECT id,account_id,event_type,occurred_at FROM app_v2.auth_events;
DO $$
BEGIN
 IF EXISTS (SELECT FROM pg_roles WHERE rolname='codevia_reader') THEN
  GRANT SELECT ON app_v2.registered_users,app_v2.login_history TO codevia_reader;
 END IF;
END $$;
