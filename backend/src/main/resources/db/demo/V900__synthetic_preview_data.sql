DO $$ BEGIN
 IF current_database() <> 'ratvion_demo' THEN RAISE EXCEPTION 'Synthetic demo data requires dedicated demo database'; END IF;
END $$;
INSERT INTO tenant.colleges(id,name,code,city) VALUES
 ('a0000000-0000-0000-0000-000000000001','Aarambh Institute (Demo)','DEMO-01','Pune'),
 ('a0000000-0000-0000-0000-000000000002','Horizon College (Demo)','DEMO-02','Kolhapur');
INSERT INTO iam.memberships(subject,college_id,role)
SELECT 'demo-'||lower(role),'a0000000-0000-0000-0000-000000000001',role FROM unnest(ARRAY['COLLEGE_ADMIN','TPO','DEPARTMENT_ADMIN','FACULTY','STUDENT']) role;
INSERT INTO tenant.departments(id,college_id,name,code) VALUES ('b0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000001','Computer Applications','BCA');
INSERT INTO tenant.programs(id,college_id,department_id,name) VALUES ('c0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000001','b0000000-0000-0000-0000-000000000001','BCA');
INSERT INTO tenant.department_assignments(college_id,department_id,subject,role) VALUES
 ('a0000000-0000-0000-0000-000000000001','b0000000-0000-0000-0000-000000000001','demo-department_admin','DEPARTMENT_ADMIN'),
 ('a0000000-0000-0000-0000-000000000001','b0000000-0000-0000-0000-000000000001','demo-faculty','FACULTY');
INSERT INTO academic.students(id,college_id,subject,enrollment_no,full_name,email,program,graduation_year,program_id) VALUES
 ('d0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000001','demo-student','DEMO-001','Aarav (Demo)','student@example.invalid','BCA',2028,'c0000000-0000-0000-0000-000000000001'),
 ('d0000000-0000-0000-0000-000000000002','a0000000-0000-0000-0000-000000000001',null,'DEMO-002','Isha (Demo)','isha@example.invalid','BCA',2028,'c0000000-0000-0000-0000-000000000001'),
 ('d0000000-0000-0000-0000-000000000003','a0000000-0000-0000-0000-000000000002',null,'DEMO-003','Sam (Demo)','sam@example.invalid','BSc',2028,null);
INSERT INTO academic.education_records(college_id,student_id,qualification,institution,score,scale,verified) VALUES
 ('a0000000-0000-0000-0000-000000000001','d0000000-0000-0000-0000-000000000001','10th','Demo School',88,100,true),
 ('a0000000-0000-0000-0000-000000000001','d0000000-0000-0000-0000-000000000001','12th','Demo College',82,100,false);
INSERT INTO placement.companies(id,name,website,contact_email) VALUES ('e0000000-0000-0000-0000-000000000001','Northstar Technologies (Demo)','https://example.invalid','company@example.invalid');
INSERT INTO placement.company_memberships VALUES
 ('e0000000-0000-0000-0000-000000000001','demo-company_admin','COMPANY_ADMIN'),
 ('e0000000-0000-0000-0000-000000000001','demo-recruiter','RECRUITER');
INSERT INTO placement.drives(id,company_id,title,description,deadline,min_graduation_year) VALUES
 ('f0000000-0000-0000-0000-000000000001','e0000000-0000-0000-0000-000000000001','Java developer internship','Synthetic recruitment drive; practice the application workflow.',now()+interval '365 days',2027),
 ('f0000000-0000-0000-0000-000000000002','e0000000-0000-0000-0000-000000000001','Web development internship','Synthetic recruitment drive.',now()+interval '365 days',2027);
INSERT INTO placement.drive_colleges VALUES
 ('f0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000001'),
 ('f0000000-0000-0000-0000-000000000002','a0000000-0000-0000-0000-000000000001');
INSERT INTO placement.recruiter_drives VALUES ('f0000000-0000-0000-0000-000000000001','demo-recruiter');
INSERT INTO placement.applications(drive_id,college_id,student_id) VALUES ('f0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000001','d0000000-0000-0000-0000-000000000002');
INSERT INTO coding.problems(id,author,title,statement,difficulty,published) VALUES
 ('11000000-0000-0000-0000-000000000001','demo-problem_setter','Sum two integers','Read two space-separated integers and print their sum.','EASY',true),
 ('11000000-0000-0000-0000-000000000002','demo-problem_setter','Even or odd','Read an integer. Print EVEN if divisible by 2; otherwise print ODD.','EASY',true);
INSERT INTO coding.test_cases(problem_id,stdin,expected_output,hidden) VALUES
 ('11000000-0000-0000-0000-000000000001','3 5','8',false),
 ('11000000-0000-0000-0000-000000000001','-7 2','-5',true),
 ('11000000-0000-0000-0000-000000000002','10','EVEN',false),
 ('11000000-0000-0000-0000-000000000002','9','ODD',true);
INSERT INTO assessment.exams(id,college_id,author,title,opens_at,closes_at,duration_minutes,published) VALUES ('12000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000001','demo-college_admin','Java fundamentals',now()-interval '1 day',now()+interval '365 days',30,true);
INSERT INTO assessment.questions(exam_id,prompt,option_a,option_b,option_c,option_d,correct_option) VALUES
 ('12000000-0000-0000-0000-000000000001','Which keyword creates a subclass in Java?','extends','implements','new','import','A'),
 ('12000000-0000-0000-0000-000000000001','Which collection keeps insertion order and permits duplicates?','Set','List','Map','None','B');
INSERT INTO coding.contests(id,title,author,opens_at,closes_at,published) VALUES ('13000000-0000-0000-0000-000000000001','Campus practice challenge','demo-problem_setter',now()-interval '1 day',now()+interval '365 days',true);
INSERT INTO coding.contest_problems VALUES ('13000000-0000-0000-0000-000000000001','11000000-0000-0000-0000-000000000002');
INSERT INTO career.skills(student_id,name,level) VALUES ('d0000000-0000-0000-0000-000000000001','java','INTERMEDIATE'),('d0000000-0000-0000-0000-000000000001','sql','BEGINNER');
INSERT INTO career.projects(student_id,title,description) VALUES ('d0000000-0000-0000-0000-000000000001','Campus project (Demo)','A synthetic sample project record.');
INSERT INTO billing.plans(id,name,student_limit,annual_fee) VALUES ('14000000-0000-0000-0000-000000000001','Pilot (Demo)',100,0);
INSERT INTO billing.subscriptions VALUES ('a0000000-0000-0000-0000-000000000001','14000000-0000-0000-0000-000000000001',current_date,current_date+365);
INSERT INTO communication.notifications(subject,message) VALUES ('demo-student','Welcome to the synthetic RATVION practice workspace.');
INSERT INTO support.tickets(subject,title,description) VALUES ('demo-student','Example support ticket','Practice replying from the Support workspace.');
