
-- Add structured eligibility requirements to internships

ALTER TABLE internships
    ADD COLUMN minimum_cgpa DECIMAL(4,2) NULL,
    ADD COLUMN cgpa_scale DECIMAL(3,1) NULL,
    ADD COLUMN eligible_degrees JSON NULL,
    ADD COLUMN eligible_branches JSON NULL,
    ADD COLUMN required_skills JSON NULL,
    ADD COLUMN preferred_skills JSON NULL,
    ADD COLUMN eligible_graduation_years JSON NULL,

    ADD CONSTRAINT chk_internship_minimum_cgpa
        CHECK (
            minimum_cgpa IS NULL
            OR (
                minimum_cgpa >= 0
                AND cgpa_scale IS NOT NULL
                AND minimum_cgpa <= cgpa_scale
            )
        ),

    ADD CONSTRAINT chk_internship_cgpa_scale
        CHECK (
            cgpa_scale IS NULL
            OR cgpa_scale IN (4.0, 10.0)
        );
