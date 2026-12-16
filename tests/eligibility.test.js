
jest.mock("../services/internshipService");
jest.mock("../services/studentProfileService");

const internshipService = require("../services/internshipService");
const studentProfileService = require("../services/studentProfileService");

const { checkEligibility } = require("../services/eligibilityService");

const createInternship = (overrides = {}) => ({
    id: 1,
    minimum_cgpa: 8.0,
    cgpa_scale: 10,
    eligible_degrees: ["B.Tech"],
    eligible_branches: ["Computer Science and Engineering"],
    eligible_graduation_years: [2028, 2029],
    required_skills: ["C++", "JavaScript"],
    preferred_skills: ["Docker", "AWS"],
    ...overrides
});

const createProfile = (overrides = {}) => ({
    user_id: 1,
    degree: "B.Tech",
    branch: "Computer Science and Engineering",
    graduation_year: 2029,
    cgpa: 9.74,
    cgpa_scale: 10,
    skills: ["C++", "JavaScript", "React"],
    skills_confirmed: true,
    ...overrides
});

describe("Eligibility Service", () => {
    let internship;
    let profile;

    beforeEach(() => {
        jest.clearAllMocks();

        internship = createInternship();
        profile = createProfile();

        internshipService.getInternshipById.mockResolvedValue(internship);
        studentProfileService.getProfileByUserId.mockResolvedValue(profile);
    });

    describe("Successful eligibility calculations", () => {
        test("should return Matched when all requirements are satisfied", async () => {
            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Matched");
            expect(result.reasons).toContain("CGPA requirement satisfied.");
            expect(result.skills.required.matched).toEqual([
                "C++",
                "JavaScript"
            ]);
            expect(result.skills.required.missing).toEqual([]);
            expect(result.skills.required.uncertain).toEqual([]);
            expect(result.uncertainReasons).toEqual([]);
        });

        test("should return Not Matched when student CGPA is below the minimum", async () => {
            internship.minimum_cgpa = 9.9;

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Not Matched");
            expect(result.reasons).toContain(
                "CGPA is below the required minimum."
            );
        });

        test("should return Not Matched when confirmed required skills are missing", async () => {
            profile.skills = ["C++"];
            profile.skills_confirmed = true;

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Not Matched");
            expect(result.skills.required.matched).toEqual(["C++"]);
            expect(result.skills.required.missing).toEqual(["JavaScript"]);
            expect(result.skills.required.uncertain).toEqual([]);
        });

        test("should return Uncertain when required skills have not been confirmed", async () => {
            profile.skills_confirmed = false;
            profile.skills = ["C++"];

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Uncertain");
            expect(result.skills.required.matched).toEqual(["C++"]);
            expect(result.skills.required.missing).toEqual([]);
            expect(result.skills.required.uncertain).toContain("JavaScript");
            expect(result.uncertainReasons.length).toBeGreaterThan(0);
        });

        test("should prioritize Not Matched over Uncertain", async () => {
            internship.minimum_cgpa = 9.9;
            profile.skills_confirmed = false;
            profile.skills = [];

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Not Matched");
            expect(result.reasons).toContain(
                "CGPA is below the required minimum."
            );
            expect(result.skills.required.uncertain.length).toBeGreaterThan(0);
            expect(result.uncertainReasons.length).toBeGreaterThan(0);
        });
    });

    describe("CGPA calculations", () => {
        test("should compare CGPA correctly when scales are different", async () => {
            profile.cgpa = 8.5;
            profile.cgpa_scale = 10;

            internship.minimum_cgpa = 4;
            internship.cgpa_scale = 5;

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Matched");
        });

        test("should return Uncertain when student CGPA is unavailable", async () => {
            profile.cgpa = null;

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Uncertain");
            expect(result.uncertainReasons.length).toBeGreaterThan(0);
        });

        test("should return Uncertain when student CGPA scale is unavailable", async () => {
            profile.cgpa_scale = null;

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Uncertain");
            expect(result.uncertainReasons).toContain(
                "CGPA information is incomplete or unavailable."
            );
        });

        test("should return Uncertain when required CGPA scale is unavailable", async () => {
            internship.cgpa_scale = null;

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Uncertain");
        });
    });

    describe("Academic requirement comparisons", () => {
        test("should compare degree and branch without case sensitivity", async () => {
            profile.degree = "b.tech";
            profile.branch = "computer science and engineering";

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Matched");
            expect(result.reasons).toContain(
                "Degree requirement satisfied."
            );
            expect(result.reasons).toContain(
                "Branch requirement satisfied."
            );
        });

        test("should return Not Matched when the degree is not eligible", async () => {
            profile.degree = "BCA";

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Not Matched");
        });

        test("should return Uncertain when degree information is missing", async () => {
            profile.degree = null;

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Uncertain");
            expect(result.uncertainReasons).toContain(
                "Degree information is missing."
            );
        });

        test("should return Uncertain when branch information is missing", async () => {
            profile.branch = null;

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Uncertain");
            expect(result.uncertainReasons).toContain(
                "Branch information is missing."
            );
        });

        test("should return Not Matched when graduation year is not eligible", async () => {
            profile.graduation_year = 2030;

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Not Matched");
        });

        test("should return Uncertain when graduation year is missing", async () => {
            profile.graduation_year = null;

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Uncertain");
            expect(result.uncertainReasons).toContain(
                "Graduation year is missing."
            );
        });
    });

    describe("Skills and optional requirements", () => {
        test("should compare required skills without case sensitivity", async () => {
            profile.skills = ["c++", "javascript"];

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Matched");
            expect(result.skills.required.matched).toEqual([
                "C++",
                "JavaScript"
            ]);
        });

        test("should mark all required skills missing when an empty skills list is confirmed", async () => {
            profile.skills = [];
            profile.skills_confirmed = true;

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Not Matched");
            expect(result.skills.required.missing).toEqual([
                "C++",
                "JavaScript"
            ]);
        });

        test("should not let preferred skills affect eligibility status", async () => {
            profile.skills = ["C++", "JavaScript"];
            internship.preferred_skills = ["Docker", "AWS", "Kubernetes"];

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Matched");
            expect(result.skills.preferred.total).toBe(3);
            expect(result.skills.preferred.matched).toEqual([]);
        });

        test("should report partial preferred skill matches", async () => {
            profile.skills = ["C++", "JavaScript", "Docker"];
            internship.preferred_skills = ["Docker", "AWS"];

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Matched");
            expect(result.skills.preferred.matched).toEqual(["Docker"]);
            expect(result.skills.preferred.total).toBe(2);
        });

        test("should return Matched when no eligibility requirements are specified", async () => {
            internship.minimum_cgpa = null;
            internship.cgpa_scale = null;
            internship.eligible_degrees = null;
            internship.eligible_branches = null;
            internship.eligible_graduation_years = null;
            internship.required_skills = null;
            internship.preferred_skills = null;

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Matched");
            expect(result.uncertainReasons).toEqual([]);
        });
    });

    describe("Invalid requirement data", () => {
        test("should return Uncertain when degree requirement contains invalid JSON", async () => {
            internship.eligible_degrees = "{invalid json";

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Uncertain");
            expect(result.uncertainReasons).toContain(
                "Eligibility requirements contain invalid data and need verification."
            );
        });

        test("should return Uncertain when required skills contain invalid JSON", async () => {
            internship.required_skills = "{invalid json";

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Uncertain");
            expect(result.uncertainReasons).toContain(
                "Eligibility requirements contain invalid data and need verification."
            );
        });

        test("should return Uncertain when an eligibility array contains invalid item types", async () => {
            internship.eligible_branches = [null];

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Uncertain");
        });

        test("should not silently treat invalid preferred skills as valid requirements", async () => {
            internship.preferred_skills = "{invalid json";

            const result = await checkEligibility(1, 1);

            expect(result.status).toBe("Uncertain");
        });
    });

    describe("Missing data", () => {
        test("should return an error when the internship does not exist", async () => {
            internshipService.getInternshipById.mockResolvedValue(null);

            const result = await checkEligibility(1, 999);

            expect(result).toEqual({
                error: "Internship not found",
                statusCode: 404
            });
        });

        test("should return an error when the student profile does not exist", async () => {
            studentProfileService.getProfileByUserId.mockResolvedValue(null);

            const result = await checkEligibility(1, 1);

            expect(result).toEqual({
                error: "Student profile not found. Please create your profile first.",
                statusCode: 404
            });
        });

        test("should fetch internship and student profile using the supplied IDs", async () => {
            await checkEligibility(5, 10);

            expect(internshipService.getInternshipById).toHaveBeenCalledWith(10);
            expect(studentProfileService.getProfileByUserId).toHaveBeenCalledWith(5);
        });
    });
});
