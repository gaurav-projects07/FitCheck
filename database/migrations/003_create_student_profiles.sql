CREATE TABLE IF NOT EXISTS student_profiles (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,

    user_id INT NOT NULL UNIQUE,

    university VARCHAR(150) NULL,
    degree VARCHAR(100) NULL,
    branch VARCHAR(150) NULL,

    graduation_year SMALLINT UNSIGNED NULL,

    cgpa DECIMAL(4, 2) NULL,
    cgpa_scale DECIMAL(3, 1) NOT NULL DEFAULT 10.0,

    skills JSON NULL,

    preferred_locations JSON NULL,
    preferred_work_modes JSON NULL,
    preferred_roles JSON NULL,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_student_profiles_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT chk_student_profiles_cgpa
        CHECK (
            cgpa IS NULL OR
            (cgpa >= 0 AND cgpa <= cgpa_scale)
        ),

    CONSTRAINT chk_student_profiles_cgpa_scale
        CHECK (cgpa_scale > 0),

    CONSTRAINT chk_student_profiles_graduation_year
        CHECK (
            graduation_year IS NULL OR
            graduation_year BETWEEN 2000 AND 2100
        )
);