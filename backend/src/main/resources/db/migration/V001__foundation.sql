CREATE SCHEMA tenant;
CREATE SCHEMA iam;
CREATE SCHEMA academic;
CREATE SCHEMA placement;
CREATE SCHEMA audit;
CREATE TABLE tenant.colleges (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL CHECK (length(trim(name)) > 0),
 code text NOT NULL UNIQUE,
 city text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE iam.memberships (
 subject text NOT NULL, college_id uuid NOT NULL REFERENCES tenant.colleges(id),
 role text NOT NULL CHECK (role IN ('COLLEGE_ADMIN','TPO','DEPARTMENT_ADMIN','FACULTY','STUDENT')),
 PRIMARY KEY(subject,college_id,role)
);
CREATE TABLE academic.students (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 college_id uuid NOT NULL REFERENCES tenant.colleges(id),
 subject text UNIQUE,
 enrollment_no text NOT NULL,
 full_name text NOT NULL,
 email text NOT NULL,
 program text NOT NULL,
 graduation_year integer NOT NULL CHECK(graduation_year BETWEEN 1950 AND 2200),
 UNIQUE(college_id,enrollment_no), UNIQUE(college_id,id)
);
CREATE TABLE academic.education_records (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), college_id uuid NOT NULL, student_id uuid NOT NULL,
 qualification text NOT NULL, institution text NOT NULL, score numeric(6,2) NOT NULL,
 scale numeric(6,2) NOT NULL CHECK(scale>0), verified boolean NOT NULL DEFAULT false,
 CHECK(score BETWEEN 0 AND scale),
 FOREIGN KEY(college_id,student_id) REFERENCES academic.students(college_id,id)
);
CREATE TABLE placement.companies (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL UNIQUE,
 website text NOT NULL, contact_email text NOT NULL
);
CREATE TABLE placement.drives (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES placement.companies(id),
 title text NOT NULL, description text NOT NULL, deadline timestamptz NOT NULL, min_graduation_year int NOT NULL
);
CREATE TABLE placement.drive_colleges (
 drive_id uuid REFERENCES placement.drives(id), college_id uuid REFERENCES tenant.colleges(id),
 PRIMARY KEY(drive_id,college_id)
);
CREATE TABLE placement.applications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), drive_id uuid NOT NULL, college_id uuid NOT NULL,
 student_id uuid NOT NULL, status text NOT NULL DEFAULT 'APPLIED' CHECK(status IN ('APPLIED','SHORTLISTED','INTERVIEW','OFFERED','REJECTED','ACCEPTED')),
 applied_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(drive_id,college_id) REFERENCES placement.drive_colleges(drive_id,college_id),
 FOREIGN KEY(college_id,student_id) REFERENCES academic.students(college_id,id), UNIQUE(drive_id,student_id)
);
CREATE TABLE audit.events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, actor text NOT NULL, action text NOT NULL,
 resource_id uuid NOT NULL, happened_at timestamptz NOT NULL DEFAULT now()
);
