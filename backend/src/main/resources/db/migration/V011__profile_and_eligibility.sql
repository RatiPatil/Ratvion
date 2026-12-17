ALTER TABLE tenant.colleges ADD COLUMN address text, ADD COLUMN website text, ADD COLUMN contact_email text, ADD COLUMN university text;
ALTER TABLE placement.companies ADD COLUMN industry text, ADD COLUMN headquarters text, ADD COLUMN contact_person text, ADD COLUMN contact_phone text;
ALTER TABLE placement.drives ADD COLUMN job_type text, ADD COLUMN location text, ADD COLUMN vacancies int CHECK(vacancies>0), ADD COLUMN salary_min numeric(12,2) CHECK(salary_min>=0), ADD COLUMN salary_max numeric(12,2) CHECK(salary_max>=salary_min), ADD COLUMN required_skills text[] NOT NULL DEFAULT '{}';
CREATE TABLE career.profiles (
 student_id uuid PRIMARY KEY REFERENCES academic.students(id),
 phone text, city text, headline text, summary text, target_role text, portfolio_url text,
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE career.certifications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), student_id uuid NOT NULL REFERENCES academic.students(id),
 name text NOT NULL, issuer text NOT NULL, issued_on date NOT NULL, credential_url text
);
DO $$ BEGIN IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='ratvion_app') THEN
 GRANT SELECT,INSERT,UPDATE ON career.profiles,career.certifications TO ratvion_app;
END IF;END $$;
ALTER TABLE career.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE career.profiles FORCE ROW LEVEL SECURITY;
CREATE POLICY profile_access ON career.profiles FOR ALL USING(iam.student_owner(student_id)) WITH CHECK(iam.student_owner(student_id));
ALTER TABLE career.certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE career.certifications FORCE ROW LEVEL SECURITY;
CREATE POLICY certification_access ON career.certifications FOR ALL USING(iam.student_owner(student_id)) WITH CHECK(iam.student_owner(student_id));
