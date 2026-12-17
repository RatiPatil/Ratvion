CREATE TABLE app_v2.student_details (
 account_id uuid PRIMARY KEY REFERENCES app_v2.profiles(account_id) ON DELETE CASCADE,
 mobile text NOT NULL CHECK(mobile ~ '^[6-9][0-9]{9}$'),
 pin text NOT NULL CHECK(pin ~ '^[1-9][0-9]{5}$'),
 office text NOT NULL, taluk text NOT NULL, district text NOT NULL, state text NOT NULL,
 locality_type text NOT NULL CHECK(locality_type IN ('City','Town','Village')),
 university text NOT NULL, enrollment_year integer NOT NULL, semester integer NOT NULL CHECK(semester BETWEEN 1 AND 12),
 interests text[] NOT NULL CHECK(cardinality(interests)>0),
 confirmed_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE ON app_v2.student_details TO ratvion_app;
