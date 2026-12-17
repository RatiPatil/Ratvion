CREATE SCHEMA coding;
CREATE SCHEMA assessment;
CREATE SCHEMA career;
CREATE SCHEMA support;
CREATE TABLE coding.problems (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), author text NOT NULL,
 title text NOT NULL, statement text NOT NULL, difficulty text NOT NULL CHECK(difficulty IN ('EASY','MEDIUM','HARD')),
 published boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE coding.test_cases (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), problem_id uuid NOT NULL REFERENCES coding.problems(id),
 stdin text NOT NULL, expected_output text NOT NULL, hidden boolean NOT NULL DEFAULT true
);
CREATE TABLE coding.submissions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), problem_id uuid NOT NULL REFERENCES coding.problems(id),
 subject text NOT NULL, language_id int NOT NULL CHECK(language_id IN (50,54,62,71,63)),
 source text NOT NULL, status text NOT NULL DEFAULT 'QUEUED',
 passed int NOT NULL DEFAULT 0, total int NOT NULL DEFAULT 0,
 created_at timestamptz NOT NULL DEFAULT now(), lease_until timestamptz,
 CHECK(status IN ('QUEUED','RUNNING','ACCEPTED','WRONG_ANSWER','COMPILATION_ERROR','TIME_LIMIT','RUNTIME_ERROR','EXECUTION_ERROR'))
);
CREATE INDEX coding_submission_queue ON coding.submissions(status,created_at);
CREATE TABLE assessment.exams (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), college_id uuid NOT NULL REFERENCES tenant.colleges(id),
 author text NOT NULL, title text NOT NULL, opens_at timestamptz NOT NULL, closes_at timestamptz NOT NULL,
 duration_minutes int NOT NULL CHECK(duration_minutes BETWEEN 1 AND 180), published boolean NOT NULL DEFAULT false,
 CHECK(closes_at>opens_at), UNIQUE(college_id,id)
);
CREATE TABLE assessment.questions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), exam_id uuid NOT NULL REFERENCES assessment.exams(id),
 prompt text NOT NULL, option_a text NOT NULL, option_b text NOT NULL, option_c text NOT NULL, option_d text NOT NULL,
 correct_option text NOT NULL CHECK(correct_option IN ('A','B','C','D'))
);
CREATE TABLE assessment.attempts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), exam_id uuid NOT NULL REFERENCES assessment.exams(id),
 college_id uuid NOT NULL, student_id uuid NOT NULL, started_at timestamptz NOT NULL DEFAULT now(),
 deadline timestamptz NOT NULL, submitted_at timestamptz, score int, total int,
 FOREIGN KEY(college_id,student_id) REFERENCES academic.students(college_id,id),
 FOREIGN KEY(college_id,exam_id) REFERENCES assessment.exams(college_id,id),
 UNIQUE(exam_id,student_id)
);
CREATE TABLE assessment.answers (
 attempt_id uuid NOT NULL REFERENCES assessment.attempts(id), question_id uuid NOT NULL REFERENCES assessment.questions(id),
 selected text NOT NULL CHECK(selected IN ('A','B','C','D')), PRIMARY KEY(attempt_id,question_id)
);
CREATE TABLE career.skills (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), student_id uuid NOT NULL REFERENCES academic.students(id),
 name text NOT NULL, level text NOT NULL CHECK(level IN ('BEGINNER','INTERMEDIATE','ADVANCED')),
 UNIQUE(student_id,name)
);
CREATE TABLE support.tickets (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), subject text NOT NULL, title text NOT NULL,
 description text NOT NULL, state text NOT NULL DEFAULT 'OPEN' CHECK(state IN ('OPEN','RESOLVED')),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE support.messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), ticket_id uuid NOT NULL REFERENCES support.tickets(id),
 author text NOT NULL, body text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
