-- Existing drives remain open to all students. Never turn a deleted campus into a public drive.
ALTER TABLE app_v2.drives
 ADD COLUMN college_id uuid REFERENCES app_v2.colleges(id) ON DELETE RESTRICT,
 ADD COLUMN published_by uuid REFERENCES app_v2.accounts(id),
 ADD COLUMN closed_at timestamptz;
ALTER TABLE app_v2.applications
 ADD COLUMN reviewed_by uuid REFERENCES app_v2.accounts(id),
 ADD COLUMN reviewed_at timestamptz,
 ADD COLUMN next_step text CHECK(length(next_step)<=500),
 ADD COLUMN revision integer NOT NULL DEFAULT 0;
CREATE INDEX placement_scope ON app_v2.drives(college_id,deadline) WHERE closed_at IS NULL;
CREATE INDEX placement_review ON app_v2.applications(drive_id,status,created_at DESC);
