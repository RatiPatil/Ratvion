CREATE TABLE app_v2.accounts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text NOT NULL UNIQUE CHECK(email=lower(email)), password_hash text NOT NULL,
 role text NOT NULL DEFAULT 'STUDENT' CHECK(role IN ('STUDENT','SUPER_ADMIN')), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX one_super_admin ON app_v2.accounts(role) WHERE role='SUPER_ADMIN';
CREATE TABLE app_v2.profiles (
 account_id uuid PRIMARY KEY REFERENCES app_v2.accounts(id) ON DELETE CASCADE,
 name text NOT NULL, college text NOT NULL DEFAULT '', course text NOT NULL DEFAULT '', graduation_year int CHECK(graduation_year BETWEEN 2000 AND 2100),
 skills text NOT NULL DEFAULT '', bio text NOT NULL DEFAULT '', onboarding_complete boolean NOT NULL DEFAULT false, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE app_v2.sessions (
 token_hash text PRIMARY KEY, account_id uuid NOT NULL REFERENCES app_v2.accounts(id) ON DELETE CASCADE,
 expires_at timestamptz NOT NULL DEFAULT now()+interval '7 days'
);
CREATE INDEX sessions_expiry ON app_v2.sessions(expires_at);
CREATE TABLE app_v2.problems (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), title text NOT NULL UNIQUE, difficulty text NOT NULL CHECK(difficulty IN ('Easy','Medium','Hard')),
 topic text NOT NULL, statement text NOT NULL, input_format text NOT NULL, output_format text NOT NULL, constraints_text text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE app_v2.test_cases (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, problem_id uuid NOT NULL REFERENCES app_v2.problems(id),
 stdin text NOT NULL, expected text NOT NULL, hidden boolean NOT NULL DEFAULT true
);
CREATE TABLE app_v2.drafts (
 account_id uuid REFERENCES app_v2.accounts(id) ON DELETE CASCADE, problem_id uuid REFERENCES app_v2.problems(id), source text NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(account_id,problem_id)
);
CREATE TABLE app_v2.submissions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), account_id uuid NOT NULL REFERENCES app_v2.accounts(id), problem_id uuid NOT NULL REFERENCES app_v2.problems(id),
 source text NOT NULL, verdict text NOT NULL, passed int NOT NULL CHECK(passed>=0), total int NOT NULL CHECK(total>=passed), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX submission_progress ON app_v2.submissions(account_id,problem_id,created_at DESC);
CREATE TABLE app_v2.drives (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company text NOT NULL, title text NOT NULL, location text NOT NULL, type text NOT NULL CHECK(type IN ('Internship','Full-time')),
 description text NOT NULL, deadline date NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE app_v2.applications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), account_id uuid NOT NULL REFERENCES app_v2.accounts(id), drive_id uuid NOT NULL REFERENCES app_v2.drives(id),
 status text NOT NULL DEFAULT 'Applied' CHECK(status IN ('Applied','Shortlisted','Interview','Selected','Rejected')),
 created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(account_id,drive_id)
);
CREATE INDEX application_drive ON app_v2.applications(drive_id);
GRANT USAGE ON SCHEMA app_v2 TO ratvion_app;
GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA app_v2 TO ratvion_app;
GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA app_v2 TO ratvion_app;
