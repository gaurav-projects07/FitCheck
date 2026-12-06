
const internshipService = require("../services/internshipService");

const requiredFields = ["company", "role", "location"];

const optionalFields = [
    "description",
    "work_mode",
    "stipend_amount",
    "stipend_currency",
    "application_url",
    "source_url",
    "application_deadline"
];

const allowedFields = [...requiredFields, ...optionalFields];

const allowedWorkModes = ["Remote", "Hybrid", "On-site"];

// Validate required fields for POST and PUT
const validateRequiredFields = (data) => {
    for (const field of requiredFields) {
        if (
            typeof data[field] !== "string" ||
            !data[field].trim()
        ) {
            return "Company, role and location must be valid non-empty strings";
        }

        // Remove unnecessary spaces around required values
        data[field] = data[field].trim();
    }

    return null;
};

// Validate optional fields
const validateOptionalFields = (data) => {
    for (const field of optionalFields) {
        if (!(field in data)) {
            continue;
        }

        const value = data[field];

        if (value === null) {
            continue;
        }

        if (
            field === "description" ||
            field === "application_url" ||
            field === "source_url"
        ) {
            if (typeof value !== "string") {
                return `${field} must be a string or null`;
            }

            data[field] = value.trim() || null;

            if (
                (field === "application_url" || field === "source_url") &&
                data[field] !== null
            ) {
                try {
                    const parsedUrl = new URL(data[field]);

                    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
                        return `${field} must be a valid HTTP or HTTPS URL`;
                    }
                } catch {
                    return `${field} must be a valid URL`;
                }
            }
        }

        if (field === "work_mode") {
            if (
                typeof value !== "string" ||
                !allowedWorkModes.includes(value)
            ) {
                return "work_mode must be Remote, Hybrid or On-site";
            }
        }

        if (field === "stipend_amount") {
            if (
                typeof value !== "number" ||
                !Number.isFinite(value) ||
                value < 0 ||
                value > 99999999.99
            ) {
                return "stipend_amount must be a non-negative number within the supported range, or null";
            }

            if (!/^\d+(\.\d{1,2})?$/.test(String(value))) {
                return "stipend_amount can have at most 2 decimal places";
            }
        }

        if (field === "stipend_currency") {
            if (
                typeof value !== "string" ||
                !/^[A-Z]{3}$/.test(value)
            ) {
                return "stipend_currency must be a 3-letter uppercase currency code";
            }
        }

        if (field === "application_deadline") {
            if (
                typeof value !== "string" ||
                !/^\d{4}-\d{2}-\d{2}$/.test(value)
            ) {
                return "application_deadline must use YYYY-MM-DD format";
            }

            const date = new Date(`${value}T00:00:00.000Z`);

            if (
                Number.isNaN(date.getTime()) ||
                date.toISOString().slice(0, 10) !== value
            ) {
                return "application_deadline must be a valid calendar date";
            }
        }
    }

    return null;
};

// Validate request body
const validateBody = (body) => {
    if (
        !body ||
        typeof body !== "object" ||
        Array.isArray(body)
    ) {
        return "Request body must be a valid JSON object";
    }

    return null;
};

// Validate internship ID
const validateInternshipId = (id) => {
    const internshipId = Number(id);

    if (!Number.isInteger(internshipId) || internshipId <= 0) {
        return null;
    }

    return internshipId;
};

// GET all internships with pagination
const getAllInternships = async (req, res) => {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);
    const sortBy = req.query.sortBy ?? "newest";

    if (
        !Number.isInteger(page) ||
        page < 1 ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100
    ) {
        return res.status(400).json({
            message: "page must be a positive integer and limit must be between 1 and 100"
        });
    }

    const allowedSortOptions = ["newest", "company", "stipend"];

    if (!allowedSortOptions.includes(sortBy)) {
        return res.status(400).json({
            message: "Invalid sortBy value. Allowed values: newest, company, stipend"
        });
    }

    const result = await internshipService.getAllInternships(
        page,
        limit,
        sortBy
    );

    res.json(result);
};

// GET internship by ID
const getInternshipById = async (req, res) => {
    const internshipId = validateInternshipId(req.params.id);

    if (!internshipId) {
        return res.status(400).json({
            message: "Invalid internship ID"
        });
    }

    const internship = await internshipService.getInternshipById(
        internshipId
    );

    if (!internship) {
        return res.status(404).json({
            message: "Internship not found"
        });
    }

    res.json(internship);
};

// SEARCH internships
const searchInternships = async (req, res) => {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);
    const sortBy = req.query.sortBy ?? "newest";

    const { location, company, work_mode, stipend_type } = req.query;

    const minStipend =
        req.query.min_stipend !== undefined
            ? Number(req.query.min_stipend)
            : undefined;

    const maxStipend =
        req.query.max_stipend !== undefined
            ? Number(req.query.max_stipend)
            : undefined;

    // Validate pagination
    if (
        !Number.isInteger(page) ||
        page < 1 ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100
    ) {
        return res.status(400).json({
            message: "page must be a positive integer and limit must be between 1 and 100"
        });
    }

    // Validate sorting
    const allowedSortOptions = ["newest", "company", "stipend"];

    if (!allowedSortOptions.includes(sortBy)) {
        return res.status(400).json({
            message: "Invalid sortBy value. Allowed values: newest, company, stipend"
        });
    }

    // Validate work mode
    if (
        work_mode !== undefined &&
        !allowedWorkModes.includes(work_mode)
    ) {
        return res.status(400).json({
            message: "Invalid work_mode value"
        });
    }

    // Validate stipend type
    if (
        stipend_type !== undefined &&
        !["paid", "unpaid"].includes(stipend_type)
    ) {
        return res.status(400).json({
            message: "stipend_type must be paid or unpaid"
        });
    }

    // Validate minimum stipend
    if (
        req.query.min_stipend !== undefined &&
        (
            req.query.min_stipend.trim() === "" ||
            !Number.isFinite(minStipend) ||
            minStipend < 0
        )
    ) {
        return res.status(400).json({
            message: "min_stipend must be a non-negative number"
        });
    }

    // Validate maximum stipend
    if (
        req.query.max_stipend !== undefined &&
        (
            req.query.max_stipend.trim() === "" ||
            !Number.isFinite(maxStipend) ||
            maxStipend < 0
        )
    ) {
        return res.status(400).json({
            message: "max_stipend must be a non-negative number"
        });
    }

    // Minimum stipend cannot exceed maximum stipend
    if (
        minStipend !== undefined &&
        maxStipend !== undefined &&
        minStipend > maxStipend
    ) {
        return res.status(400).json({
            message: "min_stipend cannot be greater than max_stipend"
        });
    }

    // Fetch filtered internships
    const result = await internshipService.searchInternships(
        {
            location,
            company,
            work_mode,
            stipend_type,
            min_stipend: minStipend,
            max_stipend: maxStipend
        },
        page,
        limit,
        sortBy
    );

    // Return results with applied filter metadata
    res.json({
        ...result,
        filters: {
            location: location ?? null,
            company: company ?? null,
            work_mode: work_mode ?? null,
            stipend_type: stipend_type ?? null,
            min_stipend: minStipend ?? null,
            max_stipend: maxStipend ?? null
        },
        sortBy
    });
};

// POST create internship
const createInternship = async (req, res) => {
    const bodyError = validateBody(req.body);

    if (bodyError) {
        return res.status(400).json({ message: bodyError });
    }

    const invalidFields = Object.keys(req.body).filter(
        field => !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
        return res.status(400).json({
            message: `Invalid field(s): ${invalidFields.join(", ")}`
        });
    }

    const requiredError = validateRequiredFields(req.body);

    if (requiredError) {
        return res.status(400).json({ message: requiredError });
    }

    const optionalError = validateOptionalFields(req.body);

    if (optionalError) {
        return res.status(400).json({ message: optionalError });
    }

    const newInternship = await internshipService.createInternship(
        req.body
    );

    res.status(201).json({
        message: "Internship created successfully!",
        internship: newInternship
    });
};

// DELETE internship
const deleteInternship = async (req, res) => {
    const internshipId = validateInternshipId(req.params.id);

    if (!internshipId) {
        return res.status(400).json({
            message: "Invalid internship ID"
        });
    }

    const deletedInternship = await internshipService.deleteInternship(
        internshipId
    );

    if (!deletedInternship) {
        return res.status(404).json({
            message: "Internship not found"
        });
    }

    res.json({
        message: "Internship deleted successfully!",
        internship: deletedInternship
    });
};

// PATCH update selected internship fields

const updateInternship = async (req, res) => {
    const internshipId = validateInternshipId(req.params.id);

    if (!internshipId) {
        return res.status(400).json({
            message: "Invalid internship ID"
        });
    }

    const bodyError = validateBody(req.body);

    if (bodyError) {
        return res.status(400).json({
            message: bodyError
        });
    }

    const updates = { ...req.body };

    // ID cannot be updated through PATCH
    delete updates.id;

    // Reject fields that are not supported
    const invalidFields = Object.keys(updates).filter(
        field => !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
        return res.status(400).json({
            message: `Invalid field(s): ${invalidFields.join(", ")}`
        });
    }

    // PATCH must contain at least one update field
    if (Object.keys(updates).length === 0) {
        return res.status(400).json({
            message: "At least one field is required"
        });
    }

    // Validate and trim required fields when provided
    for (const field of requiredFields) {
        if (field in updates) {
            if (
                typeof updates[field] !== "string" ||
                !updates[field].trim()
            ) {
                return res.status(400).json({
                    message: `${field} must be a valid non-empty string`
                });
            }

            updates[field] = updates[field].trim();
        }
    }

    // Validate optional fields
    const optionalError = validateOptionalFields(updates);

    if (optionalError) {
        return res.status(400).json({
            message: optionalError
        });
    }

    // Check whether the internship exists
    const existingInternship =
        await internshipService.getInternshipById(internshipId);

    if (!existingInternship) {
        return res.status(404).json({
            message: "Internship not found"
        });
    }

    // Save the updates
    const updatedInternship =
        await internshipService.updateInternship(internshipId, updates);

    return res.status(200).json({
        message: "Internship updated successfully!",
        internship: updatedInternship
    });
};


// PUT replace entire internship
const replaceInternship = async (req, res) => {
    const internshipId = validateInternshipId(req.params.id);

    if (!internshipId) {
        return res.status(400).json({
            message: "Invalid internship ID"
        });
    }

    const bodyError = validateBody(req.body);

    if (bodyError) {
        return res.status(400).json({ message: bodyError });
    }

    const invalidFields = Object.keys(req.body).filter(
        field => field !== "id" && !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
        return res.status(400).json({
            message: `Invalid field(s): ${invalidFields.join(", ")}`
        });
    }

    const requiredError = validateRequiredFields(req.body);

    if (requiredError) {
        return res.status(400).json({ message: requiredError });
    }

    const optionalError = validateOptionalFields(req.body);

    if (optionalError) {
        return res.status(400).json({ message: optionalError });
    }

    const updatedInternship = await internshipService.replaceInternship(
        internshipId,
        req.body
    );

    if (!updatedInternship) {
        return res.status(404).json({
            message: "Internship not found"
        });
    }

    res.json({
        message: "Internship replaced successfully!",
        internship: updatedInternship
    });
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
