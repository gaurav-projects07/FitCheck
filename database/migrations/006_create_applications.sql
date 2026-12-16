
CREATE TABLE IF NOT EXISTS applications (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,

    user_id INT NOT NULL,
    internship_id INT NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'Saved',
    notes TEXT,
    applied_at DATETIME NULL,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT uq_user_internship
        UNIQUE (user_id, internship_id),

    CONSTRAINT fk_applications_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_applications_internship
        FOREIGN KEY (internship_id)
        REFERENCES internships(id)
        ON DELETE CASCADE,

    CONSTRAINT chk_application_status
        CHECK (
            status IN (
                'Saved',
                'Applied',
                'Interview',
                'Rejected',
                'Accepted'
            )
        )
);
