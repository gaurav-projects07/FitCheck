
const applicationService = require("../services/applicationService");

const ALLOWED_STATUSES = [
    "Saved",
    "Applied",
    "Interview",
    "Rejected",
    "Accepted"
];

const ALLOWED_FIELDS = [
    "internship_id",
    "status",
    "notes",
    "applied_at"
];

const validateBody = (body) => {
    return (
        body &&
        typeof body === "object" &&
        !Array.isArray(body)
    );
};

const validateApplicationData = (body, isUpdate = false) => {
    const invalidFields = Object.keys(body).filter(
        field => !ALLOWED_FIELDS.includes(field)
    );

    if (invalidFields.length > 0) {
        return `Invalid field(s): ${invalidFields.join(", ")}`;
    }

    if (
        !isUpdate &&
        (
            !Number.isSafeInteger(body.internship_id) ||
            body.internship_id <= 0
        )
    ) {
        return "internship_id must be a positive integer";
    }

    if (
        body.status !== undefined &&
        !ALLOWED_STATUSES.includes(body.status)
    ) {
        return `Status must be one of: ${ALLOWED_STATUSES.join(", ")}`;
    }

    if (body.notes !== undefined && body.notes !== null) {
        if (
            typeof body.notes !== "string" ||
            body.notes.length > 5000
        ) {
            return "Notes must be a string of at most 5000 characters";
        }
    }

    if (body.applied_at !== undefined && body.applied_at !== null) {
        if (
            typeof body.applied_at !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(body.applied_at) ||
            Number.isNaN(Date.parse(`${body.applied_at}T00:00:00Z`)) ||
            new Date(`${body.applied_at}T00:00:00Z`)
                .toISOString()
                .slice(0, 10) !== body.applied_at
        ) {
            return "applied_at must be a valid date in YYYY-MM-DD format";
        }
    }

    return null;
};

// GET /api/applications
const getApplications = async (req, res) => {
    const applications =
        await applicationService.getApplicationsByUserId(req.user.id);

    return res.status(200).json({
        applications
    });
};

// GET /api/applications/:id
const getApplication = async (req, res) => {
    const applicationId = Number(req.params.id);

    if (!Number.isSafeInteger(applicationId) || applicationId <= 0) {
        return res.status(400).json({
            message: "Invalid application ID"
        });
    }

    const application = await applicationService.getApplicationById(
        req.user.id,
        applicationId
    );

    if (!application) {
        return res.status(404).json({
            message: "Application not found"
        });
    }

    return res.status(200).json({
        application
    });
};

// POST /api/applications
const createApplication = async (req, res) => {
    if (!validateBody(req.body)) {
        return res.status(400).json({
            message: "Request body must be a valid JSON object"
        });
    }

    const validationError = validateApplicationData(req.body);

    if (validationError) {
        return res.status(400).json({
            message: validationError
        });
    }

    const internshipId = req.body.internship_id;

    try {
        const application = await applicationService.createApplication(
            req.user.id,
            internshipId,
            {
                status: req.body.status || "Saved",
                notes: req.body.notes?.trim() || null,
                applied_at: req.body.applied_at || null
            }
        );

        return res.status(201).json({
            message: "Internship saved to your application tracker",
            application
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "This internship is already in your application tracker"
            });
        }

        if (error.code === "ER_NO_REFERENCED_ROW_2") {
            return res.status(404).json({
                message: "Internship not found"
            });
        }

        throw error;
    }
};

// PATCH /api/applications/:id
const updateApplication = async (req, res) => {
    const applicationId = Number(req.params.id);

    if (!Number.isSafeInteger(applicationId) || applicationId <= 0) {
        return res.status(400).json({
            message: "Invalid application ID"
        });
    }

    if (!validateBody(req.body) || Object.keys(req.body).length === 0) {
        return res.status(400).json({
            message: "Request body must be a non-empty JSON object"
        });
    }

    const validationError = validateApplicationData(req.body, true);

    if (validationError) {
        return res.status(400).json({
            message: validationError
        });
    }

    const existingApplication =
        await applicationService.getApplicationById(
            req.user.id,
            applicationId
        );

    if (!existingApplication) {
        return res.status(404).json({
            message: "Application not found"
        });
    }

    const updateData = {};

    if (req.body.status !== undefined) {
        updateData.status = req.body.status;
    }

    if (req.body.notes !== undefined) {
        updateData.notes = req.body.notes?.trim() || null;
    }

    if (req.body.applied_at !== undefined) {
        updateData.applied_at = req.body.applied_at;
    }

    const application = await applicationService.updateApplication(
        req.user.id,
        applicationId,
        updateData
    );

    return res.status(200).json({
        message: "Application updated successfully",
        application
    });
};

// DELETE /api/applications/:id
const deleteApplication = async (req, res) => {
    const applicationId = Number(req.params.id);

    if (!Number.isSafeInteger(applicationId) || applicationId <= 0) {
        return res.status(400).json({
            message: "Invalid application ID"
        });
    }

    const deleted = await applicationService.deleteApplication(
        req.user.id,
        applicationId
    );

    if (!deleted) {
        return res.status(404).json({
            message: "Application not found"
        });
    }

    return res.status(200).json({
        message: "Application removed successfully"
    });
};

module.exports = {
    getApplications,
    getApplication,
    createApplication,
    updateApplication,
    deleteApplication
};
