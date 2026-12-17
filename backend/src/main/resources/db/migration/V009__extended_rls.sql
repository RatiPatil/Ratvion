CREATE FUNCTION iam.department_access(c uuid,d uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT iam.college_access(c,ARRAY['COLLEGE_ADMIN']) OR EXISTS(SELECT 1 FROM tenant.department_assignments a WHERE a.college_id=c AND a.department_id=d AND a.subject=iam.actor() AND iam.has_role(a.role) AND iam.college_access(c,ARRAY[a.role]))
$$;
CREATE FUNCTION iam.company_admin(c uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT iam.has_role('SUPER_ADMIN') OR (iam.has_role('COMPANY_ADMIN') AND EXISTS(SELECT 1 FROM placement.company_memberships m WHERE m.company_id=c AND m.subject=iam.actor() AND m.role='COMPANY_ADMIN'))
$$;
CREATE FUNCTION iam.exam_staff(e uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT EXISTS(SELECT 1 FROM assessment.exams x WHERE x.id=e AND iam.college_access(x.college_id,ARRAY['COLLEGE_ADMIN','TPO']))
$$;
CREATE FUNCTION iam.exam_attempt_owner(e uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT EXISTS(SELECT 1 FROM assessment.attempts a WHERE a.exam_id=e AND iam.student_owner(a.student_id))
$$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA iam FROM PUBLIC;
DO $$ BEGIN IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='ratvion_app') THEN GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA iam TO ratvion_app; END IF;END $$;
ALTER TABLE tenant.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant.departments FORCE ROW LEVEL SECURITY;
CREATE POLICY department_read ON tenant.departments FOR SELECT USING(iam.department_access(college_id,id));
CREATE POLICY department_create ON tenant.departments FOR INSERT WITH CHECK(iam.college_access(college_id,ARRAY['COLLEGE_ADMIN']));
ALTER TABLE tenant.programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant.programs FORCE ROW LEVEL SECURITY;
CREATE POLICY program_read ON tenant.programs FOR SELECT USING(iam.department_access(college_id,department_id));
CREATE POLICY program_create ON tenant.programs FOR INSERT WITH CHECK(iam.college_access(college_id,ARRAY['COLLEGE_ADMIN']));
ALTER TABLE tenant.department_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant.department_assignments FORCE ROW LEVEL SECURITY;
CREATE POLICY assignment_read ON tenant.department_assignments FOR SELECT USING(iam.college_access(college_id,ARRAY['COLLEGE_ADMIN']) OR (subject=iam.actor() AND iam.has_role(role)));
CREATE POLICY assignment_create ON tenant.department_assignments FOR INSERT WITH CHECK(iam.college_access(college_id,ARRAY['COLLEGE_ADMIN']));
ALTER TABLE placement.company_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE placement.company_memberships FORCE ROW LEVEL SECURITY;
CREATE POLICY company_member_read ON placement.company_memberships FOR SELECT USING(iam.company_admin(company_id) OR (subject=iam.actor() AND iam.has_role(role)));
CREATE POLICY company_member_create ON placement.company_memberships FOR INSERT WITH CHECK(iam.has_role('SUPER_ADMIN') OR (iam.company_admin(company_id) AND role='RECRUITER'));
ALTER TABLE placement.recruiter_drives ENABLE ROW LEVEL SECURITY;
ALTER TABLE placement.recruiter_drives FORCE ROW LEVEL SECURITY;
CREATE POLICY recruiter_drive_read ON placement.recruiter_drives FOR SELECT USING(iam.company_drive_access(drive_id) AND (subject=iam.actor() OR iam.has_role('COMPANY_ADMIN') OR iam.has_role('SUPER_ADMIN')));
CREATE POLICY recruiter_drive_create ON placement.recruiter_drives FOR INSERT WITH CHECK(iam.company_drive_access(drive_id) AND (iam.has_role('COMPANY_ADMIN') OR iam.has_role('SUPER_ADMIN')));
ALTER TABLE assessment.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment.exams FORCE ROW LEVEL SECURITY;
CREATE POLICY exam_read ON assessment.exams FOR SELECT USING(iam.college_access(college_id,ARRAY['COLLEGE_ADMIN','TPO']) OR (published AND iam.college_access(college_id,ARRAY['STUDENT'])));
CREATE POLICY exam_create ON assessment.exams FOR INSERT WITH CHECK(iam.college_access(college_id,ARRAY['COLLEGE_ADMIN','TPO']));
CREATE POLICY exam_update ON assessment.exams FOR UPDATE USING(iam.college_access(college_id,ARRAY['COLLEGE_ADMIN','TPO'])) WITH CHECK(iam.college_access(college_id,ARRAY['COLLEGE_ADMIN','TPO']));
ALTER TABLE assessment.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment.questions FORCE ROW LEVEL SECURITY;
CREATE POLICY question_read ON assessment.questions FOR SELECT USING(iam.exam_staff(exam_id) OR iam.exam_attempt_owner(exam_id));
CREATE POLICY question_create ON assessment.questions FOR INSERT WITH CHECK(iam.exam_staff(exam_id));
ALTER TABLE assessment.attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment.attempts FORCE ROW LEVEL SECURITY;
CREATE POLICY attempt_read ON assessment.attempts FOR SELECT USING(iam.student_owner(student_id) OR iam.college_access(college_id,ARRAY['COLLEGE_ADMIN','TPO']));
CREATE POLICY attempt_create ON assessment.attempts FOR INSERT WITH CHECK(iam.student_owner(student_id));
CREATE POLICY attempt_update ON assessment.attempts FOR UPDATE USING(iam.student_owner(student_id)) WITH CHECK(iam.student_owner(student_id));
ALTER TABLE assessment.answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment.answers FORCE ROW LEVEL SECURITY;
CREATE POLICY answer_read ON assessment.answers FOR SELECT USING(EXISTS(SELECT 1 FROM assessment.attempts a WHERE a.id=attempt_id));
CREATE POLICY answer_insert ON assessment.answers FOR INSERT WITH CHECK(EXISTS(SELECT 1 FROM assessment.attempts a WHERE a.id=attempt_id AND iam.student_owner(a.student_id)));
ALTER TABLE support.tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE support.tickets FORCE ROW LEVEL SECURITY;
CREATE POLICY ticket_read ON support.tickets FOR SELECT USING(subject=iam.actor() OR iam.has_role('SUPPORT_ADMIN') OR iam.has_role('SUPER_ADMIN'));
CREATE POLICY ticket_create ON support.tickets FOR INSERT WITH CHECK(subject=iam.actor());
CREATE POLICY ticket_resolve ON support.tickets FOR UPDATE USING(iam.has_role('SUPPORT_ADMIN') OR iam.has_role('SUPER_ADMIN')) WITH CHECK(iam.has_role('SUPPORT_ADMIN') OR iam.has_role('SUPER_ADMIN'));
ALTER TABLE support.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE support.messages FORCE ROW LEVEL SECURITY;
CREATE POLICY message_read ON support.messages FOR SELECT USING(EXISTS(SELECT 1 FROM support.tickets t WHERE t.id=ticket_id));
CREATE POLICY message_create ON support.messages FOR INSERT WITH CHECK(author=iam.actor() AND EXISTS(SELECT 1 FROM support.tickets t WHERE t.id=ticket_id));
ALTER TABLE audit.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit.events FORCE ROW LEVEL SECURITY;
CREATE POLICY audit_read ON audit.events FOR SELECT USING(iam.has_role('SUPER_ADMIN'));
CREATE POLICY audit_insert ON audit.events FOR INSERT WITH CHECK(actor=iam.actor());
