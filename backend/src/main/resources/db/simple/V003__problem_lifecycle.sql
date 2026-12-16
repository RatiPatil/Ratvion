ALTER TABLE app_v2.problems ADD COLUMN status text NOT NULL DEFAULT 'Published' CHECK(status IN ('Draft','Published','Archived'));
ALTER TABLE app_v2.problems ADD COLUMN hints text NOT NULL DEFAULT '';
ALTER TABLE app_v2.problems ADD COLUMN editorial text NOT NULL DEFAULT '';
CREATE INDEX problems_status ON app_v2.problems(status,difficulty,title);
ALTER TABLE app_v2.drafts ADD COLUMN language text NOT NULL DEFAULT 'javascript' CHECK(language IN ('javascript','java','python','cpp'));
ALTER TABLE app_v2.drafts DROP CONSTRAINT drafts_pkey;
ALTER TABLE app_v2.drafts ADD PRIMARY KEY(account_id,problem_id,language);
ALTER TABLE app_v2.submissions ADD COLUMN language text NOT NULL DEFAULT 'javascript' CHECK(language IN ('javascript','java','python','cpp'));
