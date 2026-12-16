
const internshipService = require("../services/internshipService");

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

const allowedFields = [
    "company",
    "role",
    "location",
    ...optionalFields
];

const eligibilityArrayFields = [
    "eligible_degrees",
    "eligible_branches",
    "required_skills",
    "preferred_skills"
];

const isValidId = (id) => {
    return /^\d+$/.test(String(id)) && Number(id) > 0;
};

const validatePagination = (page, limit) => {
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);

    if (
        !Number.isInteger(parsedPage) ||
        parsedPage < 1 ||
        !Number.isInteger(parsedLimit) ||
        parsedLimit < 1 ||
        parsedLimit > 100
    ) {
        return null;
    }

    return {
        page: parsedPage,
        limit: parsedLimit
    };
};

const validateRequestBody = (body) => {
    if (
        !body ||
        typeof body !== "object" ||
        Array.isArray(body)
    ) {
        return "Request body must be a valid JSON object";
    }

    const invalidFields = Object.keys(body).filter(
        field => !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
        return `Invalid field(s): ${invalidFields.join(", ")}`;
    }

    return null;
};

const validateRequiredFields = (data) => {
    const requiredFields = ["company", "role", "location"];

    const valid = requiredFields.every(
        field =>
            typeof data[field] === "string" &&
            data[field].trim().length > 0
    );

    if (!valid) {
        return "Company, role and location must be valid non-empty strings";
    }

    return null;
};

const trimRequiredFields = (data) => {
    for (const field of ["company", "role", "location"]) {
        if (typeof data[field] === "string") {
            data[field] = data[field].trim();
        }
    }
};

const validateOptionalFields = (data) => {
    if (
        data.description !== undefined &&
        data.description !== null &&
        typeof data.description !== "string"
    ) {
        return "description must be a string";
    }

    if (
        data.work_mode !== undefined &&
        data.work_mode !== null &&
        !["Remote", "Hybrid", "On-site"].includes(data.work_mode)
    ) {
        return "work_mode must be Remote, Hybrid or On-site";
    }

    if (
        data.stipend_amount !== undefined &&
        data.stipend_amount !== null
    ) {
        if (
            data.stipend_amount === "" ||
            !Number.isFinite(Number(data.stipend_amount)) ||
            Number(data.stipend_amount) < 0
        ) {
            return "stipend_amount must be a non-negative number";
        }

        data.stipend_amount = Number(data.stipend_amount);
    }

    if (
        data.stipend_currency !== undefined &&
        data.stipend_currency !== null &&
        (
            typeof data.stipend_currency !== "string" ||
            !/^[A-Z]{3}$/.test(data.stipend_currency)
        )
    ) {
        return "stipend_currency must be a valid three-letter uppercase currency code";
    }

    for (const field of ["application_url", "source_url"]) {
        if (
            data[field] !== undefined &&
            data[field] !== null &&
            data[field] !== ""
        ) {
            if (typeof data[field] !== "string") {
                return `${field} must be a valid URL`;
            }

            try {
                const url = new URL(data[field]);

                if (!["http:", "https:"].includes(url.protocol)) {
                    return `${field} must be a valid URL`;
                }
            } catch {
                return `${field} must be a valid URL`;
            }
        }
    }

    if (
        data.application_deadline !== undefined &&
        data.application_deadline !== null &&
        data.application_deadline !== ""
    ) {
        const date = data.application_deadline;

        if (
            typeof date !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
            Number.isNaN(Date.parse(date)) ||
            new Date(date).toISOString().slice(0, 10) !== date
        ) {
            return "application_deadline must be a valid date in YYYY-MM-DD format";
        }
    }

    return null;
};

const validateEligibilityFields = (data, existingData = {}) => {
    const mergedData = {
        ...existingData,
        ...data
    };

    if (
        data.minimum_cgpa !== undefined &&
        data.minimum_cgpa !== null
    ) {
        const cgpa = Number(data.minimum_cgpa);

        if (
            data.minimum_cgpa === "" ||
            !Number.isFinite(cgpa) ||
            cgpa < 0 ||
            cgpa > 10
        ) {
            return "minimum_cgpa must be a number between 0 and 10";
        }

        data.minimum_cgpa = cgpa;
    }

    if (
        data.cgpa_scale !== undefined &&
        data.cgpa_scale !== null
    ) {
        const scale = Number(data.cgpa_scale);

        if (![4, 10].includes(scale)) {
            return "cgpa_scale must be either 4 or 10";
        }

        data.cgpa_scale = scale;
    }

    const minimumCgpa =
        mergedData.minimum_cgpa === null ||
        mergedData.minimum_cgpa === undefined
            ? null
            : Number(mergedData.minimum_cgpa);

    const cgpaScale =
        mergedData.cgpa_scale === null ||
        mergedData.cgpa_scale === undefined
            ? null
            : Number(mergedData.cgpa_scale);

    if (minimumCgpa !== null) {
        if (![4, 10].includes(cgpaScale)) {
            return "cgpa_scale is required and must be either 4 or 10 when minimum_cgpa is provided";
        }

        if (minimumCgpa > cgpaScale) {
            return "minimum_cgpa cannot exceed cgpa_scale";
        }
    }

    for (const field of eligibilityArrayFields) {
        if (data[field] === undefined || data[field] === null) {
            continue;
        }

        if (!Array.isArray(data[field])) {
            return `${field} must be an array`;
        }

        if (
            !data[field].every(
                value =>
                    typeof value === "string" &&
                    value.trim().length > 0
            )
        ) {
            return `${field} must contain only non-empty strings`;
        }

        data[field] = data[field].map(value => value.trim());
    }

    if (
        data.eligible_graduation_years !== undefined &&
        data.eligible_graduation_years !== null
    ) {
        if (!Array.isArray(data.eligible_graduation_years)) {
            return "eligible_graduation_years must be an array";
        }

        if (
            !data.eligible_graduation_years.every(
                year =>
                    Number.isInteger(year) &&
                    year >= 2000 &&
                    year <= 2100
            )
        ) {
            return "eligible_graduation_years must contain valid years between 2000 and 2100";
        }
    }

    return null;
};

// GET all internships.
const getAllInternships = async (req, res, next) => {
    try {
        const pagination = validatePagination(
            req.query.page === undefined ? 1 : req.query.page,
            req.query.limit === undefined ? 10 : req.query.limit
        );

        if (!pagination) {
            return res.status(400).json({
                message: "Invalid pagination parameters"
            });
        }

        const sortBy = req.query.sortBy || "newest";

        if (!["newest", "company", "stipend"].includes(sortBy)) {
            return res.status(400).json({
                message: "Invalid sortBy value"
            });
        }

        const result = await internshipService.getAllInternships(
            pagination.page,
            pagination.limit,
            sortBy
        );

        return res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

// GET internship by ID.
const getInternshipById = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid internship ID"
            });
        }

        const internship = await internshipService.getInternshipById(
            Number(id)
        );

        if (!internship) {
            return res.status(404).json({
                message: "Internship not found"
            });
        }

        return res.status(200).json(internship);
    } catch (error) {
        next(error);
    }
};

// SEARCH internships.
const searchInternships = async (req, res, next) => {
    try {
        const {
            location,
            company,
            work_mode,
            stipend_type,
            min_stipend,
            max_stipend
        } = req.query;

        const pagination = validatePagination(
            req.query.page === undefined ? 1 : req.query.page,
            req.query.limit === undefined ? 10 : req.query.limit
        );

        if (!pagination) {
            return res.status(400).json({
                message: "Invalid pagination parameters"
            });
        }

        const sortBy = req.query.sortBy || "newest";

        if (!["newest", "company", "stipend"].includes(sortBy)) {
            return res.status(400).json({
                message: "Invalid sortBy value"
            });
        }

        if (
            work_mode &&
            !["Remote", "Hybrid", "On-site"].includes(work_mode)
        ) {
            return res.status(400).json({
                message: "work_mode must be Remote, Hybrid or On-site"
            });
        }

        if (
            stipend_type &&
            !["paid", "unpaid"].includes(stipend_type)
        ) {
            return res.status(400).json({
                message: "stipend_type must be paid or unpaid"
            });
        }

        let parsedMin = null;
        let parsedMax = null;

        if (min_stipend !== undefined) {
            parsedMin = Number(min_stipend);

            if (
                min_stipend === "" ||
                !Number.isFinite(parsedMin) ||
                parsedMin < 0
            ) {
                return res.status(400).json({
                    message: "min_stipend must be a non-negative number"
                });
            }
        }

        if (max_stipend !== undefined) {
            parsedMax = Number(max_stipend);

            if (
                max_stipend === "" ||
                !Number.isFinite(parsedMax) ||
                parsedMax < 0
            ) {
                return res.status(400).json({
                    message: "max_stipend must be a non-negative number"
                });
            }
        }

        if (
            parsedMin !== null &&
            parsedMax !== null &&
            parsedMin > parsedMax
        ) {
            return res.status(400).json({
                message: "min_stipend cannot be greater than max_stipend"
            });
        }

        const responseFilters = {
            location: location || null,
            company: company || null,
            work_mode: work_mode || null,
            stipend_type: stipend_type || null,
            min_stipend: parsedMin,
            max_stipend: parsedMax
        };

        // Keep unspecified numeric filters undefined for the service.
        const serviceFilters = {
            location,
            company,
            work_mode,
            stipend_type,
            min_stipend: parsedMin === null ? undefined : parsedMin,
            max_stipend: parsedMax === null ? undefined : parsedMax
        };

        const result = await internshipService.searchInternships(
            serviceFilters,
            pagination.page,
            pagination.limit,
            sortBy
        );

        return res.status(200).json({
            ...result,
            filters: responseFilters,
            sortBy
        });
    } catch (error) {
        next(error);
    }
};

// CREATE internship.
const createInternship = async (req, res, next) => {
    try {
        const data = { ...req.body };

        const bodyError = validateRequestBody(data);

        if (bodyError) {
            return res.status(400).json({
                message: bodyError
            });
        }

        const requiredError = validateRequiredFields(data);

        if (requiredError) {
            return res.status(400).json({
                message: requiredError
            });
        }

        trimRequiredFields(data);

        const optionalError = validateOptionalFields(data);

        if (optionalError) {
            return res.status(400).json({
                message: optionalError
            });
        }

        const eligibilityError = validateEligibilityFields(data);

        if (eligibilityError) {
            return res.status(400).json({
                message: eligibilityError
            });
        }

        const internship = await internshipService.createInternship(data);

        return res.status(201).json({
            message: "Internship created successfully!",
            internship
        });
    } catch (error) {
        next(error);
    }
};

// PATCH internship.
const updateInternship = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid internship ID"
            });
        }

        const data = { ...req.body };

        const bodyError = validateRequestBody(data);

        if (bodyError) {
            return res.status(400).json({
                message: bodyError
            });
        }

        if (Object.keys(data).length === 0) {
            return res.status(400).json({
                message: "At least one field is required"
            });
        }

        const existingInternship =
            await internshipService.getInternshipById(Number(id));

        if (!existingInternship) {
            return res.status(404).json({
                message: "Internship not found"
            });
        }

        for (const field of ["company", "role", "location"]) {
            if (data[field] !== undefined) {
                if (
                    typeof data[field] !== "string" ||
                    data[field].trim().length === 0
                ) {
                    return res.status(400).json({
                        message: `${field} must be a valid non-empty string`
                    });
                }

                data[field] = data[field].trim();
            }
        }

        const optionalError = validateOptionalFields(data);

        if (optionalError) {
            return res.status(400).json({
                message: optionalError
            });
        }

        const eligibilityError = validateEligibilityFields(
            data,
            existingInternship
        );

        if (eligibilityError) {
            return res.status(400).json({
                message: eligibilityError
            });
        }

        const internship = await internshipService.updateInternship(
            Number(id),
            data
        );

        return res.status(200).json({
            message: "Internship updated successfully!",
            internship
        });
    } catch (error) {
        next(error);
    }
};

// PUT replace internship.
const replaceInternship = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid internship ID"
            });
        }

        const data = { ...req.body };

        const bodyError = validateRequestBody(data);

        if (bodyError) {
            return res.status(400).json({
                message: bodyError
            });
        }

        const requiredError = validateRequiredFields(data);

        if (requiredError) {
            return res.status(400).json({
                message: requiredError
            });
        }

        trimRequiredFields(data);

        const optionalError = validateOptionalFields(data);

        if (optionalError) {
            return res.status(400).json({
                message: optionalError
            });
        }

        const eligibilityError = validateEligibilityFields(data);

        if (eligibilityError) {
            return res.status(400).json({
                message: eligibilityError
            });
        }

        const internship = await internshipService.replaceInternship(
            Number(id),
            data
        );

        if (!internship) {
            return res.status(404).json({
                message: "Internship not found"
            });
        }

        return res.status(200).json({
            message: "Internship replaced successfully!",
            internship
        });
    } catch (error) {
        next(error);
    }
};

// DELETE internship.
const deleteInternship = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid internship ID"
            });
        }

        const internship = await internshipService.deleteInternship(
            Number(id)
        );

        if (!internship) {
            return res.status(404).json({
                message: "Internship not found"
            });
        }

        return res.status(200).json({
            message: "Internship deleted successfully!",
            internship
        });
    } catch (error) {
        next(error);
    }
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
