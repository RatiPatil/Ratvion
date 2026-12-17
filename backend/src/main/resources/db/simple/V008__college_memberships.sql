ALTER TABLE app_v2.accounts DROP CONSTRAINT accounts_role_check;
ALTER TABLE app_v2.accounts ADD CONSTRAINT accounts_role_check CHECK(role IN ('STUDENT','SUPER_ADMIN','COLLEGE_ADMIN'));
CREATE TABLE app_v2.colleges (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL, code text UNIQUE NOT NULL, city text NOT NULL,
 admin_id uuid NOT NULL UNIQUE REFERENCES app_v2.accounts(id),
 created_by uuid NOT NULL REFERENCES app_v2.accounts(id),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE app_v2.college_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 student_id uuid NOT NULL REFERENCES app_v2.accounts(id),
 college_id uuid NOT NULL REFERENCES app_v2.colleges(id),
 status text NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending','Approved','Rejected')),
 requested_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 reviewed_at timestamptz, reviewed_by uuid REFERENCES app_v2.accounts(id), reason text,
 CHECK ((status='Pending' AND reviewed_at IS NULL AND reviewed_by IS NULL)
     OR (status<>'Pending' AND reviewed_at IS NOT NULL AND reviewed_by IS NOT NULL)),
 CHECK (status<>'Rejected' OR length(trim(coalesce(reason,''))) > 0)
);
CREATE UNIQUE INDEX one_current_college ON app_v2.college_requests(student_id) WHERE status IN ('Pending','Approved');
CREATE INDEX requests_by_college ON app_v2.college_requests(college_id,status,requested_at DESC);
CREATE INDEX requests_by_student ON app_v2.college_requests(student_id,requested_at DESC);
GRANT SELECT,INSERT ON app_v2.colleges,app_v2.college_requests TO ratvion_app;
GRANT UPDATE(status,reviewed_at,reviewed_by,reason) ON app_v2.college_requests TO ratvion_app;
