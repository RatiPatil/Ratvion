CREATE TABLE iam.users (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 identity_subject text NOT NULL UNIQUE,
 email text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_unique ON iam.users(lower(email));
CREATE TABLE tenant.organizations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL,
 kind text NOT NULL CHECK (kind IN ('COLLEGE','COMPANY')),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(id,kind)
);
CREATE TABLE tenant.colleges (
 id uuid PRIMARY KEY,
 kind text NOT NULL DEFAULT 'COLLEGE' CHECK(kind='COLLEGE'),
 code text NOT NULL UNIQUE,
 FOREIGN KEY(id,kind) REFERENCES tenant.organizations(id,kind)
);
CREATE TABLE iam.roles (
 code text PRIMARY KEY
);
INSERT INTO iam.roles(code) VALUES ('SUPER_ADMIN'),('COLLEGE_ADMIN'),('TPO'),('DEPARTMENT_ADMIN'),('FACULTY'),('PROBLEM_SETTER'),('COMPANY_ADMIN'),('RECRUITER'),('STUDENT'),('SUPPORT_ADMIN');
CREATE TABLE tenant.memberships (
 organization_id uuid REFERENCES tenant.organizations(id),
 user_id uuid REFERENCES iam.users(id),
 role_code text REFERENCES iam.roles(code),
 PRIMARY KEY(organization_id,user_id,role_code),
 CHECK(role_code NOT IN ('SUPER_ADMIN','SUPPORT_ADMIN'))
);
CREATE TABLE iam.platform_roles (
 user_id uuid REFERENCES iam.users(id),
 role_code text REFERENCES iam.roles(code),
 PRIMARY KEY(user_id,role_code),
 CHECK(role_code IN ('SUPER_ADMIN','SUPPORT_ADMIN','PROBLEM_SETTER'))
);
CREATE TABLE tenant.departments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 college_id uuid NOT NULL REFERENCES tenant.colleges(id),
 code text NOT NULL,
 name text NOT NULL,
 UNIQUE(college_id,id),
 UNIQUE(college_id,code)
);
CREATE TABLE academic.students (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 college_id uuid NOT NULL REFERENCES tenant.colleges(id),
 department_id uuid NOT NULL,
 user_id uuid NOT NULL REFERENCES iam.users(id),
 enrollment_number text NOT NULL,
 admission_year integer NOT NULL CHECK(admission_year BETWEEN 1900 AND 2200),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(college_id,id),
 UNIQUE(college_id,user_id),
 UNIQUE(college_id,enrollment_number),
 FOREIGN KEY(college_id,department_id) REFERENCES tenant.departments(college_id,id)
);
CREATE TABLE academic.education_records (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 college_id uuid NOT NULL,
 student_id uuid NOT NULL,
 qualification text NOT NULL CHECK(qualification IN ('SECONDARY','HIGHER_SECONDARY','DIPLOMA','UG','PG','DOCTORATE','OTHER')),
 institution text NOT NULL,
 board_or_university text,
 start_year integer,
 passing_year integer,
 score numeric(10,3),
 maximum_score numeric(10,3),
 grading_type text CHECK(grading_type IN ('PERCENTAGE','CGPA','GPA','GRADE')),
 letter_grade text,
 verification_status text NOT NULL DEFAULT 'PENDING' CHECK(verification_status IN ('PENDING','VERIFIED','REJECTED')),
 FOREIGN KEY(college_id,student_id) REFERENCES academic.students(college_id,id),
 CHECK(passing_year >= start_year),
 CHECK((score IS NULL AND maximum_score IS NULL) OR (score IS NOT NULL AND maximum_score IS NOT NULL AND score >= 0 AND maximum_score > 0 AND score <= maximum_score))
);
CREATE INDEX education_student_idx ON academic.education_records(college_id,student_id);
ALTER TABLE academic.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE academic.students FORCE ROW LEVEL SECURITY;
ALTER TABLE academic.education_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE academic.education_records FORCE ROW LEVEL SECURITY;
-- Fail closed until authenticated transaction context and runtime grants are implemented.
CREATE POLICY student_tenant ON academic.students USING (college_id = nullif(current_setting('ratvion.college_id',true),'')::uuid) WITH CHECK (college_id = nullif(current_setting('ratvion.college_id',true),'')::uuid);
CREATE POLICY education_tenant ON academic.education_records USING (college_id = nullif(current_setting('ratvion.college_id',true),'')::uuid) WITH CHECK (college_id = nullif(current_setting('ratvion.college_id',true),'')::uuid);
