CREATE TABLE tenant.departments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), college_id uuid NOT NULL REFERENCES tenant.colleges(id),
 name text NOT NULL, code text NOT NULL, UNIQUE(college_id,code), UNIQUE(college_id,id)
);
CREATE TABLE tenant.programs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), college_id uuid NOT NULL, department_id uuid NOT NULL,
 name text NOT NULL, UNIQUE(department_id,name), UNIQUE(college_id,id),
 FOREIGN KEY(college_id,department_id) REFERENCES tenant.departments(college_id,id)
);
CREATE TABLE tenant.department_assignments (
 college_id uuid NOT NULL, department_id uuid NOT NULL, subject text NOT NULL,
 role text NOT NULL CHECK(role IN ('DEPARTMENT_ADMIN','FACULTY')),
 PRIMARY KEY(department_id,subject,role),
 FOREIGN KEY(college_id,department_id) REFERENCES tenant.departments(college_id,id),
 FOREIGN KEY(subject,college_id,role) REFERENCES iam.memberships(subject,college_id,role)
);
ALTER TABLE academic.students ADD COLUMN program_id uuid;
ALTER TABLE academic.students ADD CONSTRAINT students_program_fk FOREIGN KEY(college_id,program_id) REFERENCES tenant.programs(college_id,id);
CREATE TABLE placement.company_memberships (
 company_id uuid NOT NULL REFERENCES placement.companies(id), subject text NOT NULL,
 role text NOT NULL CHECK(role IN ('COMPANY_ADMIN','RECRUITER')), PRIMARY KEY(company_id,subject,role)
);
CREATE TABLE placement.recruiter_drives (
 drive_id uuid NOT NULL REFERENCES placement.drives(id), subject text NOT NULL, PRIMARY KEY(drive_id,subject)
);
