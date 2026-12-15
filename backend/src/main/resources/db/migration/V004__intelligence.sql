CREATE SCHEMA intelligence;
CREATE TABLE intelligence.requests (
 subject text NOT NULL, bucket timestamptz NOT NULL, used int NOT NULL CHECK(used BETWEEN 1 AND 5),
 PRIMARY KEY(subject,bucket)
);
