
const pool = require("../config/db");

// Optional fields supported by FitCheck
const optionalFields = [
    "description",
    "work_mode",
    "stipend_amount",
    "stipend_currency",
    "application_url",
    "source_url",
    "application_deadline"
];

// Fields allowed during PATCH updates
const allowedUpdateFields = [
    "company",
    "role",
    "location",
    ...optionalFields
];

// GET all internships with pagination

const getAllInternships = async (
    page = 1,
    limit = 10,
    sortBy = "newest"
) => {
    const offset = (page - 1) * limit;

    const sortOptions = {
        newest: "created_at DESC, id ASC",
        company: "company ASC, id ASC",
        stipend: "stipend_amount DESC, id ASC"
    };

    const orderBy = sortOptions[sortBy] || sortOptions.newest;

    const [rows] = await pool.execute(
        `SELECT * FROM internships
         ORDER BY ${orderBy}
         LIMIT ? OFFSET ?`,
        [limit, offset]
    );

    const [countRows] = await pool.execute(
        "SELECT COUNT(*) AS total FROM internships"
    );

    const total = Number(countRows[0].total);

    return {
        internships: rows,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
    };
};


// GET internship by ID
const getInternshipById = async (id) => {
    const [rows] = await pool.execute(
        "SELECT * FROM internships WHERE id = ?",
        [id]
    );

    return rows[0] || null;
};

// SEARCH internships


const searchInternships = async (
    filters,
    page = 1,
    limit = 10,
    sortBy = "newest"
) => {
    const {
        location,
        company,
        work_mode,
        stipend_type,
        min_stipend,
        max_stipend
    } = filters;

    const conditions = [];
    const values = [];

    if (location) {
        conditions.push("location = ?");
        values.push(location);
    }

    if (company) {
        conditions.push("company = ?");
        values.push(company);
    }

    if (work_mode) {
        conditions.push("work_mode = ?");
        values.push(work_mode);
    }

    if (stipend_type === "paid") {
        conditions.push("stipend_amount > 0");
    }

    if (stipend_type === "unpaid") {
        conditions.push(
            "(stipend_amount = 0 OR stipend_amount IS NULL)"
        );
    }

    if (min_stipend !== undefined) {
        conditions.push("stipend_amount >= ?");
        values.push(min_stipend);
    }

    if (max_stipend !== undefined) {
        conditions.push("stipend_amount <= ?");
        values.push(max_stipend);
    }

    const whereClause = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    const sortOptions = {
        newest: "created_at DESC, id ASC",
        company: "company ASC, id ASC",
        stipend: "stipend_amount DESC, id ASC"
    };

    const orderBy = sortOptions[sortBy] || sortOptions.newest;

    const offset = (page - 1) * limit;

    const [rows] = await pool.execute(
        `SELECT * FROM internships
         ${whereClause}
         ORDER BY ${orderBy}
         LIMIT ? OFFSET ?`,
        [...values, limit, offset]
    );

    const [countRows] = await pool.execute(
        `SELECT COUNT(*) AS total
         FROM internships
         ${whereClause}`,
        values
    );

    const total = Number(countRows[0].total);

    return {
        internships: rows,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
    };
};



// CREATE internship
const createInternship = async (data) => {
    const company = data.company.trim();
    const role = data.role.trim();
    const location = data.location.trim();

    const optionalValues = optionalFields.map(field => {
        const value = data[field];

        return value === undefined || value === ""
            ? null
            : value;
    });

    const [result] = await pool.execute(
        `INSERT INTO internships (
            company,
            role,
            location,
            description,
            work_mode,
            stipend_amount,
            stipend_currency,
            application_url,
            source_url,
            application_deadline
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            company,
            role,
            location,
            ...optionalValues
        ]
    );

    return await getInternshipById(result.insertId);
};

// DELETE internship
const deleteInternship = async (id) => {
    const internship = await getInternshipById(id);

    if (!internship) {
        return null;
    }

    await pool.execute(
        "DELETE FROM internships WHERE id = ?",
        [id]
    );

    return internship;
};

// PATCH update selected internship fields
const updateInternship = async (id, updates) => {
    const internship = await getInternshipById(id);

    if (!internship) {
        return null;
    }

    if (
        !updates ||
        typeof updates !== "object" ||
        Array.isArray(updates)
    ) {
        throw new Error("Updates must be a valid object");
    }

    const fields = Object.keys(updates);

    if (fields.length === 0) {
        throw new Error("At least one field is required");
    }

    const invalidFields = fields.filter(
        field => !allowedUpdateFields.includes(field)
    );

    if (invalidFields.length > 0) {
        throw new Error(
            `Invalid field(s): ${invalidFields.join(", ")}`
        );
    }

    const setClause = fields
        .map(field => `${field} = ?`)
        .join(", ");

    const values = fields.map(field => updates[field]);

    values.push(id);

    await pool.execute(
        `UPDATE internships
         SET ${setClause}
         WHERE id = ?`,
        values
    );

    return await getInternshipById(id);
};

// PUT replace entire internship
const replaceInternship = async (id, data) => {
    const internship = await getInternshipById(id);

    if (!internship) {
        return null;
    }

    const optionalValues = optionalFields.map(field => {
        const value = data[field];

        return value === undefined || value === ""
            ? null
            : value;
    });

    await pool.execute(
        `UPDATE internships
         SET company = ?,
             role = ?,
             location = ?,
             description = ?,
             work_mode = ?,
             stipend_amount = ?,
             stipend_currency = ?,
             application_url = ?,
             source_url = ?,
             application_deadline = ?
         WHERE id = ?`,
        [
            data.company.trim(),
            data.role.trim(),
            data.location.trim(),
            ...optionalValues,
            id
        ]
    );

    return await getInternshipById(id);
};

module.exports = {
    getAllInternships,
    getInternshipById,
    searchInternships,
    createInternship,
    deleteInternship,
    updateInternship,
    replaceInternship
};

