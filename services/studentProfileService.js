
const pool = require("../config/db");

// Fields that can be stored in a student profile.
const PROFILE_FIELDS = {
    university: "university",
    degree: "degree",
    branch: "branch",
    graduation_year: "graduation_year",
    cgpa: "cgpa",
    cgpa_scale: "cgpa_scale",
    skills: "skills",
    skills_confirmed: "skills_confirmed",
    preferred_locations: "preferred_locations",
    preferred_work_modes: "preferred_work_modes",
    preferred_roles: "preferred_roles"
};

const JSON_FIELDS = [
    "skills",
    "preferred_locations",
    "preferred_work_modes",
    "preferred_roles"
];

// Convert JSON fields into values MySQL can store.
const prepareValue = (field, value) => {
    if (JSON_FIELDS.includes(field) && value !== null) {
        return JSON.stringify(value);
    }

    return value;
};

// Retrieve a profile using the authenticated user's ID.
const getProfileByUserId = async (userId) => {
    const [rows] = await pool.execute(
        `SELECT *
         FROM student_profiles
         WHERE user_id = ?`,
        [userId]
    );

    return rows[0] || null;
};

// Create a profile for a user.
const createProfile = async (userId, profileData = {}) => {
    const fields = Object.keys(profileData).filter(
        field => Object.hasOwn(PROFILE_FIELDS, field)
    );

    const columns = [
        "user_id",
        ...fields.map(field => PROFILE_FIELDS[field])
    ];

    const values = [
        userId,
        ...fields.map(field => prepareValue(field, profileData[field]))
    ];

    const placeholders = columns.map(() => "?").join(", ");

    await pool.execute(
        `INSERT INTO student_profiles (${columns.join(", ")})
         VALUES (${placeholders})`,
        values
    );

    return getProfileByUserId(userId);
};

// Update only the supplied profile fields.
const updateProfile = async (userId, profileData) => {
    const fields = Object.keys(profileData).filter(
        field => Object.hasOwn(PROFILE_FIELDS, field)
    );

    if (fields.length === 0) {
        return getProfileByUserId(userId);
    }

    const assignments = fields.map(
        field => `${PROFILE_FIELDS[field]} = ?`
    );

    const values = fields.map(
        field => prepareValue(field, profileData[field])
    );

    values.push(userId);

    await pool.execute(
        `UPDATE student_profiles
         SET ${assignments.join(", ")}
         WHERE user_id = ?`,
        values
    );

    return getProfileByUserId(userId);
};

module.exports = {
    getProfileByUserId,
    createProfile,
    updateProfile
};
