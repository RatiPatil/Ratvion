CREATE TABLE career.skills (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL
);
CREATE UNIQUE INDEX skill_name_unique ON career.skills(lower(name));
CREATE TABLE career.student_skills (
 college_id uuid NOT NULL,
 student_id uuid NOT NULL,
 skill_id uuid NOT NULL REFERENCES career.skills(id),
 proficiency smallint CHECK(proficiency BETWEEN 1 AND 5),
 PRIMARY KEY(college_id,student_id,skill_id),
 FOREIGN KEY(college_id,student_id) REFERENCES academic.students(college_id,id)
);
CREATE TABLE career.projects (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 college_id uuid NOT NULL,
 student_id uuid NOT NULL,
 title text NOT NULL,
 description text,
 repository_url text,
 started_on date,
 ended_on date,
 CHECK(ended_on >= started_on),
 FOREIGN KEY(college_id,student_id) REFERENCES academic.students(college_id,id)
);
CREATE INDEX project_student_idx ON career.projects(college_id,student_id);
ALTER TABLE career.student_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE career.student_skills FORCE ROW LEVEL SECURITY;
CREATE POLICY student_skill_tenant ON career.student_skills USING (college_id = nullif(current_setting('ratvion.college_id',true),'')::uuid) WITH CHECK (college_id = nullif(current_setting('ratvion.college_id',true),'')::uuid);
ALTER TABLE career.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE career.projects FORCE ROW LEVEL SECURITY;
CREATE POLICY project_tenant ON career.projects USING (college_id = nullif(current_setting('ratvion.college_id',true),'')::uuid) WITH CHECK (college_id = nullif(current_setting('ratvion.college_id',true),'')::uuid);
