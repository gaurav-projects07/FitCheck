
CREATE TABLE IF NOT EXISTS internships (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    company VARCHAR(100) NOT NULL,
    role VARCHAR(150) NOT NULL,
    location VARCHAR(100) NOT NULL,
    description TEXT,
    work_mode VARCHAR(20),
    stipend_amount DECIMAL(10,2),
    stipend_currency CHAR(3),
    application_url VARCHAR(2048),
    source_url VARCHAR(2048),
    application_deadline DATE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_stipend_nonnegative
        CHECK (stipend_amount IS NULL OR stipend_amount >= 0),

    CONSTRAINT chk_work_mode
        CHECK (
            work_mode IS NULL
            OR work_mode IN ('Remote', 'Hybrid', 'On-site')
        ),

    CONSTRAINT chk_stipend_currency
        CHECK (
            stipend_currency IS NULL
            OR REGEXP_LIKE(stipend_currency, '^[A-Z]{3}$', 'c')
        )
);
