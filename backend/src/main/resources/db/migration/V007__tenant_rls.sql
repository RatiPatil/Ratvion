-- Migration requires an administrator with BYPASSRLS for the narrowly scoped definer helpers.
-- Context is derived from a validated JWT inside the controller transaction.
-- Definer functions are owned by the migration administrator, not ratvion_app.
CREATE FUNCTION iam.actor() RETURNS text LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
 SELECT coalesce(current_setting('ratvion.subject',true),'')
$$;
CREATE FUNCTION iam.has_role(r text) RETURNS boolean LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
 SELECT coalesce(r=ANY(string_to_array(current_setting('ratvion.roles',true),',')),false)
$$;
CREATE FUNCTION iam.college_access(c uuid, roles text[]) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT iam.has_role('SUPER_ADMIN') OR EXISTS (
 SELECT 1 FROM iam.memberships m WHERE m.college_id=c AND m.subject=iam.actor() AND m.role=ANY(roles) AND iam.has_role(m.role))
$$;
CREATE FUNCTION iam.student_owner(s uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT iam.has_role('STUDENT') AND EXISTS(SELECT 1 FROM academic.students x WHERE x.id=s AND x.subject=iam.actor() AND iam.college_access(x.college_id,ARRAY['STUDENT']))
$$;
CREATE FUNCTION iam.company_drive_access(d uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT iam.has_role('SUPER_ADMIN') OR EXISTS(SELECT 1 FROM placement.drives x JOIN placement.company_memberships m ON m.company_id=x.company_id WHERE x.id=d AND m.subject=iam.actor() AND iam.has_role(m.role) AND (m.role='COMPANY_ADMIN' OR (m.role='RECRUITER' AND EXISTS(SELECT 1 FROM placement.recruiter_drives r WHERE r.drive_id=d AND r.subject=iam.actor()))))
$$;
CREATE FUNCTION iam.candidate_access(s uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT EXISTS(SELECT 1 FROM placement.applications a WHERE a.student_id=s AND iam.company_drive_access(a.drive_id))
$$;
CREATE FUNCTION iam.department_student_access(s uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT EXISTS(SELECT 1 FROM academic.students x JOIN tenant.programs p ON p.id=x.program_id JOIN tenant.department_assignments a ON a.department_id=p.department_id WHERE x.id=s AND a.subject=iam.actor() AND iam.has_role(a.role) AND iam.college_access(x.college_id,ARRAY[a.role]))
$$;
CREATE FUNCTION iam.drive_access(d uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT iam.company_drive_access(d) OR EXISTS(SELECT 1 FROM placement.drive_colleges x WHERE x.drive_id=d AND iam.college_access(x.college_id,ARRAY['COLLEGE_ADMIN','TPO','STUDENT']))
$$;
CREATE FUNCTION iam.company_access(c uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT iam.has_role('SUPER_ADMIN') OR EXISTS(SELECT 1 FROM placement.company_memberships m WHERE m.company_id=c AND m.subject=iam.actor() AND iam.has_role(m.role)) OR EXISTS(SELECT 1 FROM placement.drives d WHERE d.company_id=c AND iam.drive_access(d.id))
$$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA iam FROM PUBLIC;
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='ratvion_app') THEN GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA iam TO ratvion_app; END IF;
END $$;
ALTER TABLE iam.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE iam.memberships FORCE ROW LEVEL SECURITY;
CREATE POLICY membership_read ON iam.memberships FOR SELECT USING(subject=iam.actor() OR iam.has_role('SUPER_ADMIN'));
CREATE POLICY membership_write ON iam.memberships FOR INSERT WITH CHECK(iam.has_role('SUPER_ADMIN'));
ALTER TABLE tenant.colleges ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant.colleges FORCE ROW LEVEL SECURITY;
CREATE POLICY college_read ON tenant.colleges FOR SELECT USING(iam.college_access(id,ARRAY['COLLEGE_ADMIN','TPO','DEPARTMENT_ADMIN','FACULTY','STUDENT']));
CREATE POLICY college_insert ON tenant.colleges FOR INSERT WITH CHECK(iam.has_role('SUPER_ADMIN'));
ALTER TABLE academic.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE academic.students FORCE ROW LEVEL SECURITY;
CREATE POLICY student_read ON academic.students FOR SELECT USING(iam.college_access(college_id,ARRAY['COLLEGE_ADMIN','TPO']) OR iam.student_owner(id) OR iam.department_student_access(id) OR iam.candidate_access(id));
CREATE POLICY student_insert ON academic.students FOR INSERT WITH CHECK(iam.college_access(college_id,ARRAY['COLLEGE_ADMIN']));
CREATE POLICY student_update ON academic.students FOR UPDATE USING(iam.college_access(college_id,ARRAY['COLLEGE_ADMIN'])) WITH CHECK(iam.college_access(college_id,ARRAY['COLLEGE_ADMIN']));
ALTER TABLE academic.education_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE academic.education_records FORCE ROW LEVEL SECURITY;
CREATE POLICY education_read ON academic.education_records FOR SELECT USING(iam.college_access(college_id,ARRAY['COLLEGE_ADMIN','TPO']) OR iam.student_owner(student_id));
CREATE POLICY education_insert ON academic.education_records FOR INSERT WITH CHECK(iam.student_owner(student_id) AND NOT verified);
CREATE POLICY education_verify ON academic.education_records FOR UPDATE USING(iam.college_access(college_id,ARRAY['COLLEGE_ADMIN'])) WITH CHECK(iam.college_access(college_id,ARRAY['COLLEGE_ADMIN']));
ALTER TABLE placement.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE placement.companies FORCE ROW LEVEL SECURITY;
CREATE POLICY company_read ON placement.companies FOR SELECT USING(iam.company_access(id));
CREATE POLICY company_insert ON placement.companies FOR INSERT WITH CHECK(iam.has_role('SUPER_ADMIN'));
ALTER TABLE placement.drives ENABLE ROW LEVEL SECURITY;
ALTER TABLE placement.drives FORCE ROW LEVEL SECURITY;
CREATE POLICY drive_read ON placement.drives FOR SELECT USING(iam.drive_access(id));
CREATE POLICY drive_insert ON placement.drives FOR INSERT WITH CHECK(iam.has_role('SUPER_ADMIN'));
ALTER TABLE placement.drive_colleges ENABLE ROW LEVEL SECURITY;
ALTER TABLE placement.drive_colleges FORCE ROW LEVEL SECURITY;
CREATE POLICY drive_college_read ON placement.drive_colleges FOR SELECT USING(iam.college_access(college_id,ARRAY['COLLEGE_ADMIN','TPO','STUDENT']) OR iam.company_drive_access(drive_id));
CREATE POLICY drive_college_insert ON placement.drive_colleges FOR INSERT WITH CHECK(iam.has_role('SUPER_ADMIN'));
ALTER TABLE placement.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE placement.applications FORCE ROW LEVEL SECURITY;
CREATE POLICY application_read ON placement.applications FOR SELECT USING(iam.college_access(college_id,ARRAY['COLLEGE_ADMIN','TPO']) OR iam.student_owner(student_id) OR iam.company_drive_access(drive_id));
CREATE POLICY application_insert ON placement.applications FOR INSERT WITH CHECK(iam.student_owner(student_id));
CREATE POLICY application_update ON placement.applications FOR UPDATE USING(iam.college_access(college_id,ARRAY['COLLEGE_ADMIN','TPO']) OR iam.student_owner(student_id)) WITH CHECK(iam.college_access(college_id,ARRAY['COLLEGE_ADMIN','TPO']) OR iam.student_owner(student_id));
