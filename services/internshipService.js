
const pool = require("../config/db");

// Optional fields supported by FitCheck.
const optionalFields = [
    "description",
    "work_mode",
    "stipend_amount",
    "stipend_currency",
    "application_url",
    "source_url",
    "application_deadline",
    "minimum_cgpa",
    "cgpa_scale",
    "eligible_degrees",
    "eligible_branches",
    "required_skills",
    "preferred_skills",
    "eligible_graduation_years"
];

// Fields stored as JSON in MySQL.
const jsonFields = [
    "eligible_degrees",
    "eligible_branches",
    "required_skills",
    "preferred_skills",
    "eligible_graduation_years"
];

// Fields allowed during PATCH updates.
const allowedUpdateFields = [
    "company",
    "role",
    "location",
    ...optionalFields
];

// Normalize pagination values before using them in SQL.
const normalizePagination = (page, limit) => {
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);

    const safePage =
        Number.isSafeInteger(parsedPage) && parsedPage > 0
            ? parsedPage
            : 1;

    const safeLimit =
        Number.isSafeInteger(parsedLimit) && parsedLimit > 0
            ? parsedLimit
            : 10;

    return {
        page: safePage,
        limit: safeLimit,
        offset: (safePage - 1) * safeLimit
    };
};

// Convert JSON fields into strings for MySQL JSON columns.
const serializeValue = (field, value) => {
    if (value === undefined || value === "") {
        return null;
    }

    if (jsonFields.includes(field) && value !== null) {
        return JSON.stringify(value);
    }

    return value;
};

// GET all internships with pagination.
const getAllInternships = async (
    page = 1,
    limit = 10,
    sortBy = "newest"
) => {
    const pagination = normalizePagination(page, limit);

    const sortOptions = {
        newest: "created_at DESC, id ASC",
        company: "company ASC, id ASC",
        stipend: "stipend_amount DESC, id ASC"
    };

    const orderBy = sortOptions[sortBy] || sortOptions.newest;

    const [rows] = await pool.execute(
        `SELECT * FROM internships
         ORDER BY ${orderBy}
         LIMIT ${pagination.limit} OFFSET ${pagination.offset}`
    );

    const [countRows] = await pool.execute(
        "SELECT COUNT(*) AS total FROM internships"
    );

    const total = Number(countRows[0].total);

    return {
        internships: rows,
        total,
        page: pagination.page,
        limit: pagination.limit,
        totalPages: Math.ceil(total / pagination.limit)
    };
};

// GET internship by ID.
const getInternshipById = async (id) => {
    const [rows] = await pool.execute(
        "SELECT * FROM internships WHERE id = ?",
        [id]
    );

    return rows[0] || null;
};

// SEARCH internships.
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

    const pagination = normalizePagination(page, limit);

    const [rows] = await pool.execute(
        `SELECT * FROM internships
         ${whereClause}
         ORDER BY ${orderBy}
         LIMIT ${pagination.limit} OFFSET ${pagination.offset}`,
        values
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
        page: pagination.page,
        limit: pagination.limit,
        totalPages: Math.ceil(total / pagination.limit)
    };
};

// CREATE internship.
const createInternship = async (data) => {
    const fields = [
        "company",
        "role",
        "location",
        ...optionalFields
    ];

    const values = fields.map(field => {
        if (field === "company" || field === "role" || field === "location") {
            return data[field].trim();
        }

        return serializeValue(field, data[field]);
    });

    const placeholders = fields.map(() => "?").join(", ");

    const [result] = await pool.execute(
        `INSERT INTO internships (${fields.join(", ")})
         VALUES (${placeholders})`,
        values
    );

    return await getInternshipById(result.insertId);
};

// DELETE internship.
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

// PATCH update selected internship fields.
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

    const values = fields.map(field => {
        if (
            ["company", "role", "location"].includes(field) &&
            typeof updates[field] === "string"
        ) {
            return updates[field].trim();
        }

        return serializeValue(field, updates[field]);
    });

    values.push(id);

    await pool.execute(
        `UPDATE internships
         SET ${setClause}
         WHERE id = ?`,
        values
    );

    return await getInternshipById(id);
};

// PUT replace entire internship.
const replaceInternship = async (id, data) => {
    const internship = await getInternshipById(id);

    if (!internship) {
        return null;
    }

    const fields = [
        "company",
        "role",
        "location",
        ...optionalFields
    ];

    const assignments = fields
        .map(field => `${field} = ?`)
        .join(", ");

    const values = fields.map(field => {
        if (["company", "role", "location"].includes(field)) {
            return data[field].trim();
        }

        return serializeValue(field, data[field]);
    });

    values.push(id);

    await pool.execute(
        `UPDATE internships
         SET ${assignments}
         WHERE id = ?`,
        values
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
