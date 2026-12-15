CREATE SCHEMA billing;
CREATE SCHEMA communication;
CREATE SCHEMA storage;
CREATE TABLE billing.plans (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL UNIQUE,
 student_limit int NOT NULL CHECK(student_limit>0), annual_fee numeric(12,2) NOT NULL CHECK(annual_fee>=0),
 currency text NOT NULL DEFAULT 'INR' CHECK(currency='INR')
);
CREATE TABLE billing.subscriptions (
 college_id uuid PRIMARY KEY REFERENCES tenant.colleges(id), plan_id uuid NOT NULL REFERENCES billing.plans(id),
 starts_on date NOT NULL, ends_on date NOT NULL, CHECK(ends_on>=starts_on)
);
CREATE TABLE communication.notifications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), subject text NOT NULL, message text NOT NULL,
 read_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE storage.documents (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), student_id uuid NOT NULL REFERENCES academic.students(id),
 name text NOT NULL, category text NOT NULL CHECK(category IN ('RESUME','CERTIFICATE','ACADEMIC')),
 content bytea NOT NULL CHECK(octet_length(content) BETWEEN 5 AND 5242880), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE career.projects (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), student_id uuid NOT NULL REFERENCES academic.students(id),
 title text NOT NULL, description text NOT NULL
);
CREATE FUNCTION communication.application_notice() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NEW.status IS DISTINCT FROM OLD.status THEN
  INSERT INTO communication.notifications(subject,message)
  SELECT s.subject,'Your application status changed to '||NEW.status FROM academic.students s WHERE s.id=NEW.student_id AND s.subject IS NOT NULL;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER application_notice AFTER UPDATE OF status ON placement.applications FOR EACH ROW EXECUTE FUNCTION communication.application_notice();
REVOKE ALL ON FUNCTION communication.application_notice() FROM PUBLIC;
DO $$ DECLARE s text; BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='ratvion_app') THEN
  FOREACH s IN ARRAY ARRAY['billing','communication','storage','career'] LOOP
   EXECUTE format('GRANT USAGE ON SCHEMA %I TO ratvion_app',s);
   EXECUTE format('GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA %I TO ratvion_app',s);
  END LOOP;
 END IF;
END $$;
ALTER TABLE communication.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE communication.notifications FORCE ROW LEVEL SECURITY;
CREATE POLICY notifications_read ON communication.notifications FOR SELECT USING(subject=iam.actor());
CREATE POLICY notifications_update ON communication.notifications FOR UPDATE USING(subject=iam.actor()) WITH CHECK(subject=iam.actor());
ALTER TABLE storage.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE storage.documents FORCE ROW LEVEL SECURITY;
CREATE POLICY document_read ON storage.documents FOR SELECT USING(iam.student_owner(student_id));
CREATE POLICY document_insert ON storage.documents FOR INSERT WITH CHECK(iam.student_owner(student_id));
ALTER TABLE career.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE career.projects FORCE ROW LEVEL SECURITY;
CREATE POLICY project_read ON career.projects FOR SELECT USING(iam.student_owner(student_id));
CREATE POLICY project_insert ON career.projects FOR INSERT WITH CHECK(iam.student_owner(student_id));
ALTER TABLE career.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE career.skills FORCE ROW LEVEL SECURITY;
CREATE POLICY skill_read ON career.skills FOR SELECT USING(iam.student_owner(student_id));
CREATE POLICY skill_insert ON career.skills FOR INSERT WITH CHECK(iam.student_owner(student_id));
CREATE POLICY skill_update ON career.skills FOR UPDATE USING(iam.student_owner(student_id)) WITH CHECK(iam.student_owner(student_id));
ALTER TABLE billing.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing.subscriptions FORCE ROW LEVEL SECURITY;
CREATE POLICY subscription_read ON billing.subscriptions FOR SELECT USING(iam.college_access(college_id,ARRAY['COLLEGE_ADMIN']));
CREATE POLICY subscription_write ON billing.subscriptions FOR ALL USING(iam.has_role('SUPER_ADMIN')) WITH CHECK(iam.has_role('SUPER_ADMIN'));
