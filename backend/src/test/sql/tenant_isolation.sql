-- Run only against a disposable CI database after applying all migrations.
INSERT INTO tenant.colleges(id,name,code,city) VALUES
 ('10000000-0000-0000-0000-000000000001','College One','C1','City'),
 ('10000000-0000-0000-0000-000000000002','College Two','C2','City');
INSERT INTO iam.memberships VALUES ('admin-one','10000000-0000-0000-0000-000000000001','COLLEGE_ADMIN'),('student-one','10000000-0000-0000-0000-000000000001','STUDENT');
INSERT INTO academic.students(id,college_id,subject,enrollment_no,full_name,email,program,graduation_year) VALUES
 ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','student-one','1','One','one@example.test','BCA',2028),
 ('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000002','student-two','2','Two','two@example.test','BCA',2028);
SET ROLE ratvion_app;
BEGIN;
SELECT set_config('ratvion.subject','admin-one',true),set_config('ratvion.roles','COLLEGE_ADMIN',true);
DO $$ BEGIN
 IF (SELECT count(*) FROM academic.students)<>1 THEN RAISE EXCEPTION 'Admin student isolation failed'; END IF;
 IF (SELECT count(*) FROM tenant.colleges)<>1 THEN RAISE EXCEPTION 'College isolation failed'; END IF;
 BEGIN
  INSERT INTO academic.students(college_id,enrollment_no,full_name,email,program,graduation_year) VALUES ('10000000-0000-0000-0000-000000000002','3','Forbidden','bad@example.test','BCA',2028);
  RAISE EXCEPTION 'Cross-college insert unexpectedly succeeded';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
END $$;
COMMIT;
BEGIN;
DO $$ BEGIN
 IF (SELECT count(*) FROM academic.students)<>0 THEN RAISE EXCEPTION 'Transaction context leaked'; END IF;
END $$;
SELECT set_config('ratvion.subject','student-one',true),set_config('ratvion.roles','STUDENT',true);
DO $$ BEGIN
 IF (SELECT count(*) FROM academic.students)<>1 THEN RAISE EXCEPTION 'Student self scope failed'; END IF;
END $$;
COMMIT;
RESET ROLE;
INSERT INTO placement.companies(id,name,website,contact_email) VALUES ('30000000-0000-0000-0000-000000000001','Company One','https://example.test','company@example.test');
INSERT INTO placement.drives(id,company_id,title,description,deadline,min_graduation_year) VALUES ('40000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001','Developer','Role',now()+interval '1 day',2027);
INSERT INTO placement.drive_colleges VALUES ('40000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001');
INSERT INTO placement.company_memberships VALUES ('30000000-0000-0000-0000-000000000001','recruiter-one','RECRUITER');
INSERT INTO placement.recruiter_drives VALUES ('40000000-0000-0000-0000-000000000001','recruiter-one');
INSERT INTO placement.applications(id,drive_id,college_id,student_id) VALUES ('50000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001');
SET ROLE ratvion_app;
BEGIN;
SELECT set_config('ratvion.subject','recruiter-one',true),set_config('ratvion.roles','RECRUITER',true);
DO $$ BEGIN
 IF (SELECT count(*) FROM placement.applications)<>1 THEN RAISE EXCEPTION 'Assigned recruiter access failed'; END IF;
 IF (SELECT count(*) FROM academic.students)<>1 THEN RAISE EXCEPTION 'Candidate isolation failed'; END IF;
END $$;
COMMIT;
BEGIN;
SELECT set_config('ratvion.subject','admin-one',true),set_config('ratvion.roles','COLLEGE_ADMIN',true);
UPDATE placement.applications SET status='SHORTLISTED' WHERE id='50000000-0000-0000-0000-000000000001';
COMMIT;
BEGIN;
SELECT set_config('ratvion.subject','student-one',true),set_config('ratvion.roles','STUDENT',true);
DO $$ BEGIN
 IF (SELECT count(*) FROM communication.notifications)<>1 THEN RAISE EXCEPTION 'Student notification failed'; END IF;
END $$;
COMMIT;
RESET ROLE;
