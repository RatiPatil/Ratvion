CREATE TABLE iam.permissions (
 code text PRIMARY KEY,
 description text NOT NULL
);
CREATE TABLE iam.role_permissions (
 role_code text REFERENCES iam.roles(code),
 permission_code text REFERENCES iam.permissions(code),
 PRIMARY KEY(role_code,permission_code)
);
CREATE TABLE tenant.programs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 college_id uuid NOT NULL,
 department_id uuid NOT NULL,
 code text NOT NULL,
 name text NOT NULL,
 duration_semesters integer NOT NULL CHECK(duration_semesters BETWEEN 1 AND 24),
 UNIQUE(college_id,id),
 UNIQUE(college_id,code),
 FOREIGN KEY(college_id,department_id) REFERENCES tenant.departments(college_id,id)
);
CREATE TABLE academic.enrollments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 college_id uuid NOT NULL,
 student_id uuid NOT NULL,
 program_id uuid NOT NULL,
 started_on date NOT NULL,
 ended_on date,
 status text NOT NULL CHECK(status IN ('ACTIVE','COMPLETED','WITHDRAWN')),
 FOREIGN KEY(college_id,student_id) REFERENCES academic.students(college_id,id),
 FOREIGN KEY(college_id,program_id) REFERENCES tenant.programs(college_id,id),
 CHECK(ended_on >= started_on)
);
CREATE UNIQUE INDEX enrollment_active_unique ON academic.enrollments(college_id,student_id) WHERE status='ACTIVE';
ALTER TABLE academic.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE academic.enrollments FORCE ROW LEVEL SECURITY;
CREATE POLICY enrollment_tenant ON academic.enrollments USING (college_id = nullif(current_setting('ratvion.college_id',true),'')::uuid) WITH CHECK (college_id = nullif(current_setting('ratvion.college_id',true),'')::uuid);
