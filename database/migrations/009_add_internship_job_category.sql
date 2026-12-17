ALTER TABLE internships
ADD COLUMN job_category VARCHAR(40) NULL
AFTER role;

CREATE INDEX idx_internships_job_category
ON internships (job_category);