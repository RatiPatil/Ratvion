CREATE TABLE academic.semester_records (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), college_id uuid NOT NULL, student_id uuid NOT NULL,
 semester int NOT NULL CHECK(semester BETWEEN 1 AND 20), name text NOT NULL, credits numeric(5,2) NOT NULL CHECK(credits>=0),
 score numeric(6,2) NOT NULL CHECK(score>=0), scale numeric(6,2) NOT NULL CHECK(scale>0 AND score<=scale),
 backlogs int NOT NULL DEFAULT 0 CHECK(backlogs>=0), verified boolean NOT NULL DEFAULT false,
 FOREIGN KEY(college_id,student_id) REFERENCES academic.students(college_id,id), UNIQUE(student_id,semester)
);
CREATE TABLE placement.interview_schedule (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), application_id uuid NOT NULL REFERENCES placement.applications(id),
 round_name text NOT NULL, scheduled_at timestamptz NOT NULL, venue text NOT NULL,
 status text NOT NULL DEFAULT 'SCHEDULED' CHECK(status IN ('SCHEDULED','COMPLETED','CANCELLED')),
 feedback text, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE placement.offers (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), application_id uuid NOT NULL UNIQUE REFERENCES placement.applications(id),
 position text NOT NULL, annual_ctc numeric(12,2) NOT NULL CHECK(annual_ctc>=0), currency text NOT NULL DEFAULT 'INR',
 joining_date date NOT NULL, terms text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE FUNCTION iam.application_access(app uuid, write_mode boolean) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT EXISTS(SELECT 1 FROM placement.applications a WHERE a.id=app AND (iam.college_access(a.college_id,ARRAY['COLLEGE_ADMIN','TPO']) OR iam.company_drive_access(a.drive_id) OR (NOT write_mode AND iam.student_owner(a.student_id))))
$$;
REVOKE ALL ON FUNCTION iam.application_access(uuid,boolean) FROM PUBLIC;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='ratvion_app') THEN
  GRANT EXECUTE ON FUNCTION iam.application_access(uuid,boolean) TO ratvion_app;
  GRANT SELECT,INSERT,UPDATE ON academic.semester_records,placement.interview_schedule,placement.offers TO ratvion_app;
 END IF;
END $$;
ALTER TABLE academic.semester_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE academic.semester_records FORCE ROW LEVEL SECURITY;
CREATE POLICY semester_read ON academic.semester_records FOR SELECT USING(iam.student_owner(student_id) OR iam.college_access(college_id,ARRAY['COLLEGE_ADMIN','TPO']));
CREATE POLICY semester_insert ON academic.semester_records FOR INSERT WITH CHECK(iam.student_owner(student_id) AND NOT verified);
CREATE POLICY semester_verify ON academic.semester_records FOR UPDATE USING(iam.college_access(college_id,ARRAY['COLLEGE_ADMIN'])) WITH CHECK(iam.college_access(college_id,ARRAY['COLLEGE_ADMIN']));
ALTER TABLE placement.interview_schedule ENABLE ROW LEVEL SECURITY;
ALTER TABLE placement.interview_schedule FORCE ROW LEVEL SECURITY;
CREATE POLICY interview_read ON placement.interview_schedule FOR SELECT USING(iam.application_access(application_id,false));
CREATE POLICY interview_insert ON placement.interview_schedule FOR INSERT WITH CHECK(iam.application_access(application_id,true));
CREATE POLICY interview_update ON placement.interview_schedule FOR UPDATE USING(iam.application_access(application_id,true)) WITH CHECK(iam.application_access(application_id,true));
ALTER TABLE placement.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE placement.offers FORCE ROW LEVEL SECURITY;
CREATE POLICY offer_read ON placement.offers FOR SELECT USING(iam.application_access(application_id,false));
CREATE POLICY offer_insert ON placement.offers FOR INSERT WITH CHECK(iam.application_access(application_id,true));
