
const studentProfileService = require("../services/studentProfileService");

const ALLOWED_FIELDS = [
    "university",
    "degree",
    "branch",
    "graduation_year",
    "cgpa",
    "cgpa_scale",
    "skills",
    "skills_confirmed",
    "preferred_locations",
    "preferred_work_modes",
    "preferred_roles"
];

const STRING_LIMITS = {
    university: 150,
    degree: 100,
    branch: 150
};

const ARRAY_FIELDS = [
    "skills",
    "preferred_locations",
    "preferred_work_modes",
    "preferred_roles"
];

const ALLOWED_WORK_MODES = [
    "Remote",
    "Hybrid",
    "On-site"
];

// Validate that the request body is a JSON object.
const validateBody = (body) => {
    return (
        body &&
        typeof body === "object" &&
        !Array.isArray(body)
    );
};

// Validate profile fields before sending them to the service.
const validateProfileData = (body, existingProfile = null) => {
    const invalidFields = Object.keys(body).filter(
        field => !ALLOWED_FIELDS.includes(field)
    );

    if (invalidFields.length > 0) {
        return `Invalid field(s): ${invalidFields.join(", ")}`;
    }

    for (const [field, maxLength] of Object.entries(STRING_LIMITS)) {
        const value = body[field];

        if (value === undefined || value === null) {
            continue;
        }

        if (
            typeof value !== "string" ||
            !value.trim() ||
            value.trim().length > maxLength
        ) {
            return `${field} must be a non-empty string of at most ${maxLength} characters`;
        }
    }

    if (body.skills_confirmed !== undefined) {
        if (typeof body.skills_confirmed !== "boolean") {
            return "skills_confirmed must be a boolean";
        }
    }

    if (body.graduation_year !== undefined && body.graduation_year !== null) {
        if (
            !Number.isInteger(body.graduation_year) ||
            body.graduation_year < 2000 ||
            body.graduation_year > 2100
        ) {
            return "Graduation year must be an integer between 2000 and 2100";
        }
    }

    if (body.cgpa_scale !== undefined) {
        if (![4, 10].includes(Number(body.cgpa_scale))) {
            return "CGPA scale must be either 4 or 10";
        }
    }

    // Determine the effective CGPA scale after applying the update.
    const cgpaScale = body.cgpa_scale !== undefined
        ? Number(body.cgpa_scale)
        : existingProfile
            ? Number(existingProfile.cgpa_scale)
            : 10;

    // Determine the effective CGPA after applying the update.
    const cgpa = Object.prototype.hasOwnProperty.call(body, "cgpa")
        ? body.cgpa
        : existingProfile
            ? existingProfile.cgpa
            : null;

    // Validate the resulting CGPA against the resulting scale.
    if (cgpa !== undefined && cgpa !== null) {
        const numericCgpa = Number(cgpa);

        if (
            !Number.isFinite(numericCgpa) ||
            numericCgpa < 0 ||
            numericCgpa > cgpaScale
        ) {
            return `CGPA must be a number between 0 and ${cgpaScale}`;
        }

        // Incoming CGPA values must be JSON numbers.
        if (
            Object.prototype.hasOwnProperty.call(body, "cgpa") &&
            typeof body.cgpa !== "number"
        ) {
            return `CGPA must be a number between 0 and ${cgpaScale}`;
        }
    }

    for (const field of ARRAY_FIELDS) {
        const value = body[field];

        if (value === undefined || value === null) {
            continue;
        }

        if (
            !Array.isArray(value) ||
            !value.every(
                item => typeof item === "string" && item.trim().length > 0
            )
        ) {
            return `${field} must be an array of non-empty strings`;
        }
    }

    if (body.preferred_work_modes) {
        const invalidModes = body.preferred_work_modes.filter(
            mode => !ALLOWED_WORK_MODES.includes(mode)
        );

        if (invalidModes.length > 0) {
            return "Preferred work modes must contain only Remote, Hybrid or On-site";
        }
    }

    return null;
};

// Clean string fields before storing them.
const normalizeProfileData = (body) => {
    const normalized = { ...body };

    for (const field of Object.keys(STRING_LIMITS)) {
        if (typeof normalized[field] === "string") {
            normalized[field] = normalized[field].trim();
        }
    }

    for (const field of ARRAY_FIELDS) {
        if (Array.isArray(normalized[field])) {
            normalized[field] = normalized[field].map(
                item => item.trim()
            );
        }
    }

    if (normalized.cgpa_scale !== undefined) {
        normalized.cgpa_scale = Number(normalized.cgpa_scale);
    }

    return normalized;
};

// Get the authenticated user's student profile.
const getProfile = async (req, res) => {
    const profile = await studentProfileService.getProfileByUserId(
        req.user.id
    );

    if (!profile) {
        return res.status(404).json({
            message: "Student profile not found"
        });
    }

    return res.status(200).json({
        profile
    });
};

// Create a student profile.
const createProfile = async (req, res) => {
    if (!validateBody(req.body)) {
        return res.status(400).json({
            message: "Request body must be a valid JSON object"
        });
    }

    const validationError = validateProfileData(req.body);

    if (validationError) {
        return res.status(400).json({
            message: validationError
        });
    }

    const existingProfile =
        await studentProfileService.getProfileByUserId(req.user.id);

    if (existingProfile) {
        return res.status(409).json({
            message: "Student profile already exists"
        });
    }

    const profile = await studentProfileService.createProfile(
        req.user.id,
        normalizeProfileData(req.body)
    );

    return res.status(201).json({
        message: "Student profile created successfully",
        profile
    });
};

// Update an existing student profile.
const updateProfile = async (req, res) => {
    if (!validateBody(req.body)) {
        return res.status(400).json({
            message: "Request body must be a valid JSON object"
        });
    }

    if (Object.keys(req.body).length === 0) {
        return res.status(400).json({
            message: "At least one profile field is required"
        });
    }

    const existingProfile =
        await studentProfileService.getProfileByUserId(req.user.id);

    if (!existingProfile) {
        return res.status(404).json({
            message: "Student profile not found"
        });
    }

    // Validate the incoming changes against the existing profile.
    const validationError = validateProfileData(
        req.body,
        existingProfile
    );

    if (validationError) {
        return res.status(400).json({
            message: validationError
        });
    }

    const profile = await studentProfileService.updateProfile(
        req.user.id,
        normalizeProfileData(req.body)
    );

    return res.status(200).json({
        message: "Student profile updated successfully",
        profile
    });
};

module.exports = {
    getProfile,
    createProfile,
    updateProfile
};
