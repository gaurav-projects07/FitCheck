
const internshipService = require("./internshipService");
const studentProfileService = require("./studentProfileService");

// Safely parse JSON arrays returned by MySQL.
// Returns null for missing values and invalid data.
const parseJsonArray = (value) => {
    if (value === null || value === undefined) {
        return null;
    }

    if (Array.isArray(value)) {
        return value.every(item =>
            typeof item === "string" ||
            typeof item === "number"
        )
            ? value
            : null;
    }

    if (typeof value !== "string") {
        return null;
    }

    try {
        const parsed = JSON.parse(value);

        return Array.isArray(parsed) &&
            parsed.every(item =>
                typeof item === "string" ||
                typeof item === "number"
            )
            ? parsed
            : null;
    } catch {
        return null;
    }
};

// Normalize text for case-insensitive comparisons.
const normalizeText = (value) => {
    return typeof value === "string"
        ? value.trim().toLowerCase()
        : "";
};

// Check whether a value is present.
const hasValue = (value) => {
    return (
        value !== null &&
        value !== undefined &&
        String(value).trim() !== ""
    );
};

// Interpret the MySQL BOOLEAN value safely.
const isSkillsConfirmed = (value) => {
    return value === true || value === 1 || value === "1";
};

// Compare CGPA proportionally across supported scales.
const compareCgpa = (
    studentCgpa,
    studentScale,
    minimumCgpa,
    requiredScale
) => {
    if (
        !hasValue(studentCgpa) ||
        !hasValue(studentScale) ||
        !hasValue(minimumCgpa) ||
        !hasValue(requiredScale)
    ) {
        return null;
    }

    const studentValue = Number(studentCgpa);
    const studentScaleValue = Number(studentScale);
    const minimumValue = Number(minimumCgpa);
    const requiredScaleValue = Number(requiredScale);

    if (
        !Number.isFinite(studentValue) ||
        !Number.isFinite(studentScaleValue) ||
        !Number.isFinite(minimumValue) ||
        !Number.isFinite(requiredScaleValue) ||
        studentScaleValue <= 0 ||
        requiredScaleValue <= 0
    ) {
        return null;
    }

    const studentRatio = studentValue / studentScaleValue;
    const requiredRatio = minimumValue / requiredScaleValue;

    return studentRatio >= requiredRatio;
};

// Compare a student's value against an allowed list.
// Returns null when the student information is missing.
const compareAllowedValue = (studentValue, allowedValues) => {
    if (!hasValue(studentValue)) {
        return null;
    }

    return allowedValues.some(
        value => normalizeText(String(value)) ===
            normalizeText(String(studentValue))
    );
};

// Compare required skills using exact matches only.
const compareSkills = (
    studentSkills,
    requiredSkills,
    skillsConfirmed
) => {
    const student = parseJsonArray(studentSkills);

    if (!requiredSkills.length) {
        return {
            matched: [],
            missing: [],
            uncertain: []
        };
    }

    if (!student && !skillsConfirmed) {
        return {
            matched: [],
            missing: [],
            uncertain: requiredSkills
        };
    }

    const normalizedStudentSkills = new Set(
        (student || []).map(skill => normalizeText(String(skill)))
    );

    const matched = [];
    const missing = [];
    const uncertain = [];

    for (const skill of requiredSkills) {
        if (normalizedStudentSkills.has(normalizeText(String(skill)))) {
            matched.push(skill);
        } else if (skillsConfirmed) {
            missing.push(skill);
        } else {
            uncertain.push(skill);
        }
    }

    return {
        matched,
        missing,
        uncertain
    };
};

// Calculate internship eligibility for a student.
const checkEligibility = async (userId, internshipId) => {
    const [internship, profile] = await Promise.all([
        internshipService.getInternshipById(internshipId),
        studentProfileService.getProfileByUserId(userId)
    ]);

    if (!internship) {
        return {
            error: "Internship not found",
            statusCode: 404
        };
    }

    if (!profile) {
        return {
            error: "Student profile not found. Please create your profile first.",
            statusCode: 404
        };
    }

    const reasons = [];
    const uncertainReasons = [];

    let hasMismatch = false;
    let hasUncertainty = false;

    // Validate internship requirement arrays.
    const arrayRequirements = [
        "eligible_degrees",
        "eligible_branches",
        "eligible_graduation_years",
        "required_skills",
        "preferred_skills"
    ];

    const parsedRequirements = {};

    for (const field of arrayRequirements) {
        const value = internship[field];

        if (value === null || value === undefined) {
            parsedRequirements[field] = [];
            continue;
        }

        const parsed = parseJsonArray(value);

        if (!parsed) {
            hasUncertainty = true;
            uncertainReasons.push(
                "Eligibility requirements contain invalid data and need verification."
            );

            parsedRequirements[field] = [];
        } else {
            parsedRequirements[field] = parsed;
        }
    }

    // CGPA requirement.
    if (
        internship.minimum_cgpa !== null &&
        internship.minimum_cgpa !== undefined
    ) {
        const cgpaMatch = compareCgpa(
            profile.cgpa,
            profile.cgpa_scale,
            internship.minimum_cgpa,
            internship.cgpa_scale
        );

        if (cgpaMatch === false) {
            hasMismatch = true;
            reasons.push("CGPA is below the required minimum.");
        } else if (cgpaMatch === null) {
            hasUncertainty = true;
            uncertainReasons.push(
                "CGPA information is incomplete or unavailable."
            );
        } else {
            reasons.push("CGPA requirement satisfied.");
        }
    }

    // Degree requirement.
    const eligibleDegrees = parsedRequirements.eligible_degrees;

    if (eligibleDegrees.length > 0) {
        const degreeMatch = compareAllowedValue(
            profile.degree,
            eligibleDegrees
        );

        if (degreeMatch === false) {
            hasMismatch = true;
            reasons.push(
                "Degree does not meet the eligibility requirement."
            );
        } else if (degreeMatch === null) {
            hasUncertainty = true;
            uncertainReasons.push("Degree information is missing.");
        } else {
            reasons.push("Degree requirement satisfied.");
        }
    }

    // Branch requirement.
    const eligibleBranches = parsedRequirements.eligible_branches;

    if (eligibleBranches.length > 0) {
        const branchMatch = compareAllowedValue(
            profile.branch,
            eligibleBranches
        );

        if (branchMatch === false) {
            hasMismatch = true;
            reasons.push(
                "Branch does not meet the eligibility requirement."
            );
        } else if (branchMatch === null) {
            hasUncertainty = true;
            uncertainReasons.push("Branch information is missing.");
        } else {
            reasons.push("Branch requirement satisfied.");
        }
    }

    // Graduation year requirement.
    const graduationYears =
        parsedRequirements.eligible_graduation_years;

    if (graduationYears.length > 0) {
        if (!hasValue(profile.graduation_year)) {
            hasUncertainty = true;
            uncertainReasons.push("Graduation year is missing.");
        } else {
            const graduationMatch = graduationYears.some(
                year => Number(year) === Number(profile.graduation_year)
            );

            if (graduationMatch) {
                reasons.push(
                    "Graduation year requirement satisfied."
                );
            } else {
                hasMismatch = true;
                reasons.push(
                    "Graduation year is not eligible."
                );
            }
        }
    }

    // Required skills.
    const skillResult = compareSkills(
        profile.skills,
        parsedRequirements.required_skills,
        isSkillsConfirmed(profile.skills_confirmed)
    );

    if (skillResult.missing.length > 0) {
        hasMismatch = true;

        reasons.push(
            `Required skills missing: ${skillResult.missing.join(", ")}.`
        );
    }

    if (skillResult.uncertain.length > 0) {
        hasUncertainty = true;

        uncertainReasons.push(
            `Skills need confirmation: ${skillResult.uncertain.join(", ")}.`
        );
    }

    // Preferred skills are informational only.
    const preferredSkills = parsedRequirements.preferred_skills;

    const studentSkills = parseJsonArray(profile.skills) || [];

    const normalizedStudentSkills = new Set(
        studentSkills.map(skill => normalizeText(String(skill)))
    );

    const preferredSkillMatches = preferredSkills.filter(
        skill => normalizedStudentSkills.has(
            normalizeText(String(skill))
        )
    );

    // A definitive mismatch takes priority over uncertainty.
    let status = "Matched";

    if (hasMismatch) {
        status = "Not Matched";
    } else if (hasUncertainty) {
        status = "Uncertain";
    }

    return {
        internshipId: internship.id,
        studentId: userId,
        status,
        reasons,
        uncertainReasons,
        skills: {
            required: skillResult,
            preferred: {
                matched: preferredSkillMatches,
                total: preferredSkills.length
            }
        }
    };
};

module.exports = {
    checkEligibility
};
