-- One activity row per student, problem and local day. Never record source here.
CREATE TABLE app_v2.practice_days (
  account_id uuid NOT NULL REFERENCES app_v2.accounts(id) ON DELETE CASCADE,
  practice_date date NOT NULL,
  problem_id uuid NOT NULL REFERENCES app_v2.problems(id),
  PRIMARY KEY (account_id, practice_date, problem_id)
);
GRANT SELECT, INSERT ON app_v2.practice_days TO ratvion_app;
CREATE INDEX recent_student_drafts ON app_v2.drafts(account_id, updated_at DESC);
CREATE INDEX public_problem_examples ON app_v2.test_cases(problem_id, id) WHERE NOT hidden;
CREATE INDEX college_review_queue ON app_v2.college_requests(status,requested_at DESC);

-- Only the migration owner should modify migration history.
REVOKE ALL ON app_v2.flyway_schema_history FROM ratvion_app;
REVOKE ALL ON app_v2.practice_days FROM PUBLIC;
