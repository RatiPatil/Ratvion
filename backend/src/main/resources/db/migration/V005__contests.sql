CREATE TABLE coding.contests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), title text NOT NULL, author text NOT NULL,
 opens_at timestamptz NOT NULL, closes_at timestamptz NOT NULL,
 published boolean NOT NULL DEFAULT false, CHECK(closes_at>opens_at)
);
CREATE TABLE coding.contest_problems (
 contest_id uuid NOT NULL REFERENCES coding.contests(id), problem_id uuid NOT NULL REFERENCES coding.problems(id),
 PRIMARY KEY(contest_id,problem_id)
);
CREATE TABLE coding.contest_registrations (
 contest_id uuid NOT NULL REFERENCES coding.contests(id), subject text NOT NULL,
 display_name text NOT NULL, PRIMARY KEY(contest_id,subject), UNIQUE(contest_id,display_name)
);
ALTER TABLE coding.submissions ADD COLUMN contest_id uuid;
ALTER TABLE coding.submissions ADD CONSTRAINT submission_contest_problem_fk FOREIGN KEY(contest_id,problem_id) REFERENCES coding.contest_problems(contest_id,problem_id);
ALTER TABLE coding.submissions ADD CONSTRAINT submission_contest_registration_fk FOREIGN KEY(contest_id,subject) REFERENCES coding.contest_registrations(contest_id,subject);
