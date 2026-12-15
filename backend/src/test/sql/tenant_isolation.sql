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
