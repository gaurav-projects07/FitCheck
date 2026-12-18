
const pool = require("../../config/db");

const SUPPORTED_PLATFORMS = ["greenhouse", "lever", "ashby"];

const SUPPORTED_JOB_CATEGORIES = [
    "software_engineering",
    "data_ai",
    "cybersecurity",
    "hardware_embedded",
    "product_design",
    "business_operations",
    "other",
    "uncategorized"
];

const ELIGIBILITY_ARRAY_FIELDS = [
    "eligible_degrees",
    "eligible_branches",
    "required_skills",
    "preferred_skills",
    "eligible_graduation_years"
];

const formatDatabaseDateTime = (value) => {
    const date = value instanceof Date
        ? value
        : new Date(value);

    if (Number.isNaN(date.getTime())) {
        throw new Error("Invalid internship timestamp");
    }

    return date.toISOString().slice(0, 19).replace("T", " ");
};

const validateEligibilityArray = (value, field) => {
    if (value === null || value === undefined) {
        return null;
    }

    if (
        !Array.isArray(value) ||
        !value.every(item =>
            typeof item === "string" ||
            typeof item === "number"
        )
    ) {
        throw new Error(
            `Invalid ${field}: expected an array of strings or numbers`
        );
    }

    return value;
};

const validateCgpaRequirement = (internship) => {
    const minimumCgpa = internship.minimum_cgpa;
    const cgpaScale = internship.cgpa_scale;

    if (
        minimumCgpa === null ||
        minimumCgpa === undefined
    ) {
        if (cgpaScale !== null && cgpaScale !== undefined) {
            throw new Error(
                "CGPA scale cannot be provided without a minimum CGPA"
            );
        }

        return;
    }

    const minimum = Number(minimumCgpa);
    const scale = Number(cgpaScale);

    if (
        !Number.isFinite(minimum) ||
        !Number.isFinite(scale) ||
        minimum <= 0 ||
        scale <= 0 ||
        minimum > scale
    ) {
        throw new Error(
            "A valid minimum CGPA and grading scale are required"
        );
    }
};

const validateInternship = (internship) => {
    if (!internship || typeof internship !== "object") {
        throw new Error("A valid internship object is required");
    }

    const requiredFields = [
        "company",
        "role",
        "location",
        "source_platform",
        "source_board",
        "external_job_id",
        "application_url"
    ];

    for (const field of requiredFields) {
        if (
            typeof internship[field] !== "string" ||
            !internship[field].trim()
        ) {
            throw new Error(
                `A valid ${field} is required for ingestion`
            );
        }
    }

    if (!SUPPORTED_PLATFORMS.includes(internship.source_platform)) {
        throw new Error("Unsupported internship source platform");
    }

    if (
        internship.job_category !== null &&
        internship.job_category !== undefined &&
        !SUPPORTED_JOB_CATEGORIES.includes(internship.job_category)
    ) {
        throw new Error("Unsupported internship job category");
    }

    try {
        const applicationUrl = new URL(internship.application_url);

        if (!["http:", "https:"].includes(applicationUrl.protocol)) {
            throw new Error();
        }
    } catch {
        throw new Error("A valid application URL is required");
    }

    validateCgpaRequirement(internship);

    for (const field of ELIGIBILITY_ARRAY_FIELDS) {
        validateEligibilityArray(internship[field], field);
    }
};

const serializeEligibilityArray = (value) => {
    if (value === null || value === undefined) {
        return null;
    }

    return JSON.stringify(value);
};

const upsertInternship = async (internship) => {
    validateInternship(internship);

    const fields = [
        "company",
        "role",
        "job_category",
        "location",
        "description",
        "work_mode",
        "stipend_amount",
        "stipend_currency",
        "minimum_cgpa",
        "cgpa_scale",
        "eligible_degrees",
        "eligible_branches",
        "required_skills",
        "preferred_skills",
        "eligible_graduation_years",
        "application_url",
        "source_url",
        "application_deadline",
        "source_platform",
        "source_board",
        "external_job_id",
        "listing_status",
        "last_seen_at",
        "last_verified_at"
    ];

    const values = [
        internship.company.trim(),
        internship.role.trim(),
        internship.job_category || "uncategorized",
        internship.location.trim(),
        internship.description || null,
        internship.work_mode || null,
        internship.stipend_amount ?? null,
        internship.stipend_currency || null,
        internship.minimum_cgpa ?? null,
        internship.cgpa_scale ?? null,
        serializeEligibilityArray(internship.eligible_degrees),
        serializeEligibilityArray(internship.eligible_branches),
        serializeEligibilityArray(internship.required_skills),
        serializeEligibilityArray(internship.preferred_skills),
        serializeEligibilityArray(internship.eligible_graduation_years),
        internship.application_url.trim(),
        internship.source_url || null,
        internship.application_deadline || null,
        internship.source_platform.trim(),
        internship.source_board.trim(),
        internship.external_job_id.trim(),
        "open",
        formatDatabaseDateTime(internship.last_seen_at),
        formatDatabaseDateTime(internship.last_verified_at)
    ];

    const placeholders = fields.map(() => "?").join(", ");

    const updateFields = [
        "company",
        "role",
        "job_category",
        "location",
        "description",
        "work_mode",
        "stipend_amount",
        "stipend_currency",
        "minimum_cgpa",
        "cgpa_scale",
        "eligible_degrees",
        "eligible_branches",
        "required_skills",
        "preferred_skills",
        "eligible_graduation_years",
        "application_url",
        "source_url",
        "listing_status",
        "last_seen_at",
        "last_verified_at"
    ];

    const updateClause = updateFields
        .map(field => `${field} = VALUES(${field})`)
        .join(", ");

    const [result] = await pool.execute(
        `INSERT INTO internships (${fields.join(", ")})
         VALUES (${placeholders})
         ON DUPLICATE KEY UPDATE ${updateClause}`,
        values
    );

    return {
        action: result.affectedRows === 1
            ? "inserted"
            : "updated",
        internshipId: result.insertId || null
    };
};

const upsertInternships = async (internships) => {
    if (!Array.isArray(internships)) {
        throw new Error("Internships must be provided as an array");
    }

    const results = {
        inserted: 0,
        updated: 0,
        failed: 0,
        errors: []
    };

    for (const internship of internships) {
        try {
            const result = await upsertInternship(internship);

            results[result.action]++;
        } catch (error) {
            results.failed++;

            results.errors.push({
                company: internship?.company || null,
                role: internship?.role || null,
                message: error.message
            });
        }
    }

    return results;
};

/**
 * Closes previously open listings that were not returned
 * by a successfully completed source-board fetch.
 *
 * An empty observedJobIds array is valid and closes all
 * currently open listings belonging to that exact board.
 */
const closeMissingInternships = async (
    sourcePlatform,
    sourceBoard,
    observedJobIds
) => {
    if (
        typeof sourcePlatform !== "string" ||
        !SUPPORTED_PLATFORMS.includes(sourcePlatform)
    ) {
        throw new Error("A supported source platform is required");
    }

    if (
        typeof sourceBoard !== "string" ||
        !sourceBoard.trim()
    ) {
        throw new Error("A valid source board is required");
    }

    if (!Array.isArray(observedJobIds)) {
        throw new Error("Observed job IDs must be provided as an array");
    }

    for (const jobId of observedJobIds) {
        if (
            typeof jobId !== "string" ||
            !jobId.trim()
        ) {
            throw new Error("Every observed job ID must be a non-empty string");
        }
    }

    const uniqueJobIds = [...new Set(
        observedJobIds.map(jobId => jobId.trim())
    )];

    let query = `
        UPDATE internships
        SET
            listing_status = 'closed',
            last_verified_at = CURRENT_TIMESTAMP
        WHERE source_platform = ?
          AND source_board = ?
          AND listing_status = 'open'
    `;

    const values = [
        sourcePlatform,
        sourceBoard.trim()
    ];

    if (uniqueJobIds.length > 0) {
        const placeholders = uniqueJobIds.map(() => "?").join(", ");

        query += `
          AND external_job_id NOT IN (${placeholders})
        `;

        values.push(...uniqueJobIds);
    }

    const [result] = await pool.execute(query, values);

    return {
        closed: result.affectedRows
    };
};

module.exports = {
    upsertInternship,
    upsertInternships,
    closeMissingInternships
};
