
const eligibilityService = require("../services/eligibilityService");

// GET eligibility for the authenticated student and requested internship.
const checkEligibility = async (req, res, next) => {
    try {
        const internshipId = Number(req.params.id);

        // Validate internship ID.
        if (!Number.isSafeInteger(internshipId) || internshipId <= 0) {
            return res.status(400).json({
                message: "Invalid internship ID"
            });
        }

        // Authentication middleware provides the logged-in user's ID.
        if (!req.user || !req.user.id) {
            return res.status(401).json({
                message: "Authentication token is required"
            });
        }

        const eligibility = await eligibilityService.checkEligibility(
            req.user.id,
            internshipId
        );

        // Handle errors returned by the eligibility service.
        if (eligibility.error) {
            return res.status(eligibility.statusCode || 500).json({
                message: eligibility.error
            });
        }

        return res.status(200).json({
            message: "Eligibility calculated successfully",
            eligibility
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    checkEligibility
};
