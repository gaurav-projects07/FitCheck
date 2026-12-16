
const pool = require("../config/db");

// Retrieve all applications belonging to a student.
const getApplicationsByUserId = async (userId) => {
    const [rows] = await pool.execute(
        `SELECT
            a.id,
            a.user_id,
            a.internship_id,
            a.status,
            a.notes,
            a.applied_at,
            a.created_at,
            a.updated_at,
            i.company,
            i.role,
            i.location,
            i.work_mode,
            i.stipend_amount,
            i.stipend_currency,
            i.application_url,
            i.source_url,
            i.application_deadline
         FROM applications a
         INNER JOIN internships i
            ON a.internship_id = i.id
         WHERE a.user_id = ?
         ORDER BY a.updated_at DESC`,
        [userId]
    );

    return rows;
};

// Retrieve one application belonging to a student.
const getApplicationById = async (userId, applicationId) => {
    const [rows] = await pool.execute(
        `SELECT
            a.id,
            a.user_id,
            a.internship_id,
            a.status,
            a.notes,
            a.applied_at,
            a.created_at,
            a.updated_at,
            i.company,
            i.role,
            i.location,
            i.work_mode,
            i.stipend_amount,
            i.stipend_currency,
            i.application_url,
            i.source_url,
            i.application_deadline
         FROM applications a
         INNER JOIN internships i
            ON a.internship_id = i.id
         WHERE a.user_id = ?
            AND a.id = ?`,
        [userId, applicationId]
    );

    return rows[0] || null;
};

// Save an internship to a student's application tracker.
const createApplication = async (
    userId,
    internshipId,
    applicationData = {}
) => {
    const {
        status = "Saved",
        notes = null,
        applied_at = null
    } = applicationData;

    const [result] = await pool.execute(
        `INSERT INTO applications (
            user_id,
            internship_id,
            status,
            notes,
            applied_at
        )
        VALUES (?, ?, ?, ?, ?)`,
        [
            userId,
            internshipId,
            status,
            notes,
            applied_at
        ]
    );

    return getApplicationById(userId, result.insertId);
};

// Update an existing application.
const updateApplication = async (
    userId,
    applicationId,
    applicationData
) => {
    const allowedFields = [
        "status",
        "notes",
        "applied_at"
    ];

    const fields = Object.keys(applicationData).filter(
        field => allowedFields.includes(field)
    );

    if (fields.length === 0) {
        return getApplicationById(userId, applicationId);
    }

    const assignments = fields.map(
        field => `${field} = ?`
    );

    const values = fields.map(
        field => applicationData[field]
    );

    values.push(userId, applicationId);

    await pool.execute(
        `UPDATE applications
         SET ${assignments.join(", ")}
         WHERE user_id = ?
            AND id = ?`,
        values
    );

    return getApplicationById(userId, applicationId);
};

// Remove an application from a student's tracker.
const deleteApplication = async (userId, applicationId) => {
    const [result] = await pool.execute(
        `DELETE FROM applications
         WHERE user_id = ?
            AND id = ?`,
        [userId, applicationId]
    );

    return result.affectedRows > 0;
};

module.exports = {
    getApplicationsByUserId,
    getApplicationById,
    createApplication,
    updateApplication,
    deleteApplication
};
