
ALTER TABLE internships
ADD COLUMN source_platform VARCHAR(30) NULL,
ADD COLUMN source_board VARCHAR(150) NULL,
ADD COLUMN external_job_id VARCHAR(255) NULL,
ADD COLUMN listing_status VARCHAR(20) NOT NULL DEFAULT 'open',
ADD COLUMN last_seen_at DATETIME NULL,
ADD COLUMN last_verified_at DATETIME NULL;

CREATE UNIQUE INDEX unique_internship_source
ON internships (source_platform, source_board, external_job_id);

CREATE INDEX idx_internships_listing_status
ON internships (listing_status);

