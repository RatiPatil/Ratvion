ALTER TABLE coding.problems ADD COLUMN input_format text NOT NULL DEFAULT '', ADD COLUMN output_format text NOT NULL DEFAULT '',
 ADD COLUMN constraints_text text NOT NULL DEFAULT '', ADD COLUMN editorial text NOT NULL DEFAULT '';
ALTER TABLE coding.submissions ADD COLUMN lease_token uuid;
CREATE INDEX coding_submissions_subject_problem ON coding.submissions(subject,problem_id,created_at DESC);
CREATE INDEX coding_submissions_solved ON coding.submissions(subject,problem_id) WHERE status='ACCEPTED';
CREATE TABLE coding.problem_topics (
 problem_id uuid NOT NULL REFERENCES coding.problems(id), topic text NOT NULL CHECK(length(topic) BETWEEN 1 AND 60),
 PRIMARY KEY(problem_id,topic)
);
CREATE INDEX coding_topic_lookup ON coding.problem_topics(topic,problem_id);
CREATE TABLE coding.bookmarks (
 subject text NOT NULL,problem_id uuid NOT NULL REFERENCES coding.problems(id),
 created_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(subject,problem_id)
);
CREATE TABLE coding.drafts (
 subject text NOT NULL,problem_id uuid NOT NULL REFERENCES coding.problems(id),
 language_id int NOT NULL CHECK(language_id IN (50,54,62,71,63)),
 source text NOT NULL CHECK(length(source)<=50000),updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(subject,problem_id,language_id)
);
CREATE TABLE coding.runs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),subject text NOT NULL,problem_id uuid NOT NULL REFERENCES coding.problems(id),
 language_id int NOT NULL CHECK(language_id IN (50,54,62,71,63)),
 source text NOT NULL CHECK(length(source)<=50000),stdin text NOT NULL CHECK(length(stdin)<=20000),
 status text NOT NULL DEFAULT 'QUEUED' CHECK(status IN ('QUEUED','RUNNING','ACCEPTED','COMPILATION_ERROR','TIME_LIMIT','RUNTIME_ERROR','EXECUTION_ERROR')),
 stdout text,diagnostic text,created_at timestamptz NOT NULL DEFAULT now(),lease_until timestamptz,lease_token uuid
);
CREATE INDEX coding_runs_queue ON coding.runs(status,created_at);
CREATE INDEX coding_runs_subject ON coding.runs(subject,created_at DESC);
CREATE TABLE coding.submission_cases (
 submission_id uuid NOT NULL REFERENCES coding.submissions(id),case_number int NOT NULL CHECK(case_number>0),
 verdict text NOT NULL CHECK(verdict IN ('ACCEPTED','WRONG_ANSWER','COMPILATION_ERROR','TIME_LIMIT','RUNTIME_ERROR','EXECUTION_ERROR')),
 PRIMARY KEY(submission_id,case_number)
);
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='ratvion_app') THEN
  GRANT SELECT,INSERT,UPDATE ON coding.problem_topics,coding.bookmarks,coding.drafts,coding.runs,coding.submission_cases TO ratvion_app;
  GRANT DELETE ON coding.bookmarks,coding.submission_cases TO ratvion_app;
 END IF;
END $$;
