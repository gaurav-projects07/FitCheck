

const pool = require("../config/db");

const {
    upsertInternship,
    upsertInternships,
    closeMissingInternships
} = require("../services/collectors/internshipIngestionService");

const mockInternship = (overrides = {}) => ({
    company: "Example",
    role: "Software Engineering Intern",
    job_category: "software_engineering",
    location: "Bengaluru, India",
    description: "Software engineering internship.",
    work_mode: "Hybrid",
    stipend_amount: 50000,
    stipend_currency: "INR",
    application_url: "https://example.com/internship/101",
    source_url: "https://boards.greenhouse.io/example",
    application_deadline: null,
    source_platform: "greenhouse",
    source_board: "example",
    external_job_id: "101",
    last_seen_at: "2026-12-17T10:00:00.000Z",
    last_verified_at: "2026-12-17T10:00:00.000Z",
    ...overrides
});

describe("upsertInternship", () => {
    let executeSpy;

    beforeEach(() => {
        executeSpy = jest
            .spyOn(pool, "execute")
            .mockResolvedValue([
                {
                    affectedRows: 1,
                    insertId: 123
                },
                []
            ]);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("inserts a new internship", async () => {
        const result = await upsertInternship(
            mockInternship()
        );

        expect(result).toEqual({
            action: "inserted",
            internshipId: 123
        });

        expect(executeSpy).toHaveBeenCalledTimes(1);

        const [query, values] = executeSpy.mock.calls[0];

        expect(query).toContain("INSERT INTO internships");
        expect(query).toContain("ON DUPLICATE KEY UPDATE");
        expect(query).toContain("source_platform");
        expect(query).toContain("source_board");
        expect(query).toContain("external_job_id");

        expect(values).toEqual([
            "Example",
            "Software Engineering Intern",
            "software_engineering",
            "Bengaluru, India",
            "Software engineering internship.",
            "Hybrid",
            50000,
            "INR",
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            "https://example.com/internship/101",
            "https://boards.greenhouse.io/example",
            null,
            "greenhouse",
            "example",
            "101",
            "open",
            "2026-12-17 10:00:00",
            "2026-12-17 10:00:00"
        ]);
    });

    test("persists eligibility requirements and serializes JSON arrays", async () => {
        await upsertInternship(
            mockInternship({
                minimum_cgpa: 8,
                cgpa_scale: 10,
                eligible_degrees: ["B.Tech", "B.E."],
                eligible_branches: ["Computer Science"],
                required_skills: ["JavaScript", "React"],
                preferred_skills: ["Docker"],
                eligible_graduation_years: [2027, 2028]
            })
        );

        const [query, values] = executeSpy.mock.calls[0];

        expect(query).toContain("minimum_cgpa");
        expect(query).toContain("cgpa_scale");
        expect(query).toContain("eligible_degrees");
        expect(query).toContain("eligible_branches");
        expect(query).toContain("required_skills");
        expect(query).toContain("preferred_skills");
        expect(query).toContain("eligible_graduation_years");

        expect(values.slice(8, 15)).toEqual([
            8,
            10,
            '["B.Tech","B.E."]',
            '["Computer Science"]',
            '["JavaScript","React"]',
            '["Docker"]',
            "[2027,2028]"
        ]);
    });

    test("updates an existing internship", async () => {
        executeSpy.mockResolvedValue([
            {
                affectedRows: 2,
                insertId: 0
            },
            []
        ]);

        const result = await upsertInternship(
            mockInternship({
                role: "Backend Developer Intern"
            })
        );

        expect(result).toEqual({
            action: "updated",
            internshipId: null
        });
    });

    test("classifies an unchanged duplicate as updated", async () => {
        executeSpy.mockResolvedValue([
            {
                affectedRows: 0,
                insertId: 0
            },
            []
        ]);

        const result = await upsertInternship(
            mockInternship()
        );

        expect(result).toEqual({
            action: "updated",
            internshipId: null
        });
    });

    test("updates all mutable listing fields on duplicate", async () => {
        await upsertInternship(mockInternship());

        const [query] = executeSpy.mock.calls[0];

        expect(query).toContain("company = VALUES(company)");
        expect(query).toContain("role = VALUES(role)");
        expect(query).toContain("job_category = VALUES(job_category)");
        expect(query).toContain("location = VALUES(location)");
        expect(query).toContain("description = VALUES(description)");
        expect(query).toContain("work_mode = VALUES(work_mode)");
        expect(query).toContain("stipend_amount = VALUES(stipend_amount)");
        expect(query).toContain("stipend_currency = VALUES(stipend_currency)");
        expect(query).toContain("minimum_cgpa = VALUES(minimum_cgpa)");
        expect(query).toContain("cgpa_scale = VALUES(cgpa_scale)");
        expect(query).toContain("eligible_degrees = VALUES(eligible_degrees)");
        expect(query).toContain("eligible_branches = VALUES(eligible_branches)");
        expect(query).toContain("required_skills = VALUES(required_skills)");
        expect(query).toContain("preferred_skills = VALUES(preferred_skills)");
        expect(query).toContain(
            "eligible_graduation_years = VALUES(eligible_graduation_years)"
        );
        expect(query).toContain("application_url = VALUES(application_url)");
        expect(query).toContain("source_url = VALUES(source_url)");
        expect(query).toContain("listing_status = VALUES(listing_status)");
        expect(query).toContain("last_seen_at = VALUES(last_seen_at)");
        expect(query).toContain("last_verified_at = VALUES(last_verified_at)");
    });

    test("defaults a missing job category to uncategorized", async () => {
        await upsertInternship(
            mockInternship({
                job_category: null
            })
        );

        const [, values] = executeSpy.mock.calls[0];

        expect(values[2]).toBe("uncategorized");
    });

    test("allows missing optional stipend information", async () => {
        await upsertInternship(
            mockInternship({
                stipend_amount: null,
                stipend_currency: null
            })
        );

        const [, values] = executeSpy.mock.calls[0];

        expect(values[6]).toBeNull();
        expect(values[7]).toBeNull();
    });

    test("allows missing optional eligibility information", async () => {
        await upsertInternship(mockInternship());

        const [, values] = executeSpy.mock.calls[0];

        expect(values.slice(8, 15)).toEqual([
            null,
            null,
            null,
            null,
            null,
            null,
            null
        ]);
    });

    test("rejects a minimum CGPA without a grading scale", async () => {
        await expect(
            upsertInternship(
                mockInternship({
                    minimum_cgpa: 8
                })
            )
        ).rejects.toThrow(
            "A valid minimum CGPA and grading scale are required"
        );

        expect(executeSpy).not.toHaveBeenCalled();
    });

    test("rejects a CGPA minimum greater than its scale", async () => {
        await expect(
            upsertInternship(
                mockInternship({
                    minimum_cgpa: 11,
                    cgpa_scale: 10
                })
            )
        ).rejects.toThrow(
            "A valid minimum CGPA and grading scale are required"
        );

        expect(executeSpy).not.toHaveBeenCalled();
    });

    test("rejects a CGPA scale without a minimum CGPA", async () => {
        await expect(
            upsertInternship(
                mockInternship({
                    cgpa_scale: 10
                })
            )
        ).rejects.toThrow(
            "CGPA scale cannot be provided without a minimum CGPA"
        );

        expect(executeSpy).not.toHaveBeenCalled();
    });

    test.each([
        ["eligible_degrees", "B.Tech"],
        ["eligible_branches", ["CSE", null]],
        ["required_skills", "JavaScript"],
        ["preferred_skills", [true]],
        ["eligible_graduation_years", { year: 2027 }]
    ])("rejects an invalid %s value", async (field, value) => {
        await expect(
            upsertInternship(
                mockInternship({
                    [field]: value
                })
            )
        ).rejects.toThrow(
            `Invalid ${field}: expected an array of strings or numbers`
        );

        expect(executeSpy).not.toHaveBeenCalled();
    });

    test("rejects a missing internship object", async () => {
        await expect(
            upsertInternship(null)
        ).rejects.toThrow(
            "A valid internship object is required"
        );

        expect(executeSpy).not.toHaveBeenCalled();
    });

    test("rejects a missing required field", async () => {
        await expect(
            upsertInternship(
                mockInternship({
                    company: " "
                })
            )
        ).rejects.toThrow(
            "A valid company is required for ingestion"
        );

        expect(executeSpy).not.toHaveBeenCalled();
    });

    test("rejects an unsupported source platform", async () => {
        await expect(
            upsertInternship(
                mockInternship({
                    source_platform: "unsupported"
                })
            )
        ).rejects.toThrow(
            "Unsupported internship source platform"
        );

        expect(executeSpy).not.toHaveBeenCalled();
    });

    test("rejects an unsupported job category", async () => {
        await expect(
            upsertInternship(
                mockInternship({
                    job_category: "invalid_category"
                })
            )
        ).rejects.toThrow(
            "Unsupported internship job category"
        );

        expect(executeSpy).not.toHaveBeenCalled();
    });

    test.each([
        "not-a-url",
        "javascript:alert(1)",
        "ftp://example.com/internship"
    ])("rejects an invalid application URL: %s", async (url) => {
        await expect(
            upsertInternship(
                mockInternship({
                    application_url: url
                })
            )
        ).rejects.toThrow(
            "A valid application URL is required"
        );

        expect(executeSpy).not.toHaveBeenCalled();
    });

    test("rejects an invalid timestamp", async () => {
        await expect(
            upsertInternship(
                mockInternship({
                    last_seen_at: "invalid-date"
                })
            )
        ).rejects.toThrow(
            "Invalid internship timestamp"
        );

        expect(executeSpy).not.toHaveBeenCalled();
    });

    test("rejects a missing source board", async () => {
        await expect(
            upsertInternship(
                mockInternship({
                    source_board: ""
                })
            )
        ).rejects.toThrow(
            "A valid source_board is required for ingestion"
        );

        expect(executeSpy).not.toHaveBeenCalled();
    });
});

describe("upsertInternships", () => {
    let executeSpy;

    beforeEach(() => {
        executeSpy = jest
            .spyOn(pool, "execute")
            .mockResolvedValue([
                {
                    affectedRows: 1,
                    insertId: 123
                },
                []
            ]);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("rejects a non-array input", async () => {
        await expect(
            upsertInternships(null)
        ).rejects.toThrow(
            "Internships must be provided as an array"
        );

        expect(executeSpy).not.toHaveBeenCalled();
    });

    test("returns zero counts for an empty array", async () => {
        const result = await upsertInternships([]);

        expect(result).toEqual({
            inserted: 0,
            updated: 0,
            failed: 0,
            errors: []
        });

        expect(executeSpy).not.toHaveBeenCalled();
    });

    test("processes multiple internships and records failures individually", async () => {
        executeSpy
            .mockResolvedValueOnce([
                {
                    affectedRows: 1,
                    insertId: 123
                },
                []
            ])
            .mockResolvedValueOnce([
                {
                    affectedRows: 2,
                    insertId: 0
                },
                []
            ]);

        const result = await upsertInternships([
            mockInternship(),
            mockInternship({
                external_job_id: "102",
                role: "Backend Developer Intern"
            }),
            mockInternship({
                company: "",
                role: "Invalid Internship"
            })
        ]);

        expect(result).toEqual({
            inserted: 1,
            updated: 1,
            failed: 1,
            errors: [
                {
                    company: null,
                    role: "Invalid Internship",
                    message: "A valid company is required for ingestion"
                }
            ]
        });

        expect(executeSpy).toHaveBeenCalledTimes(2);
    });

    test("continues processing after a database error", async () => {
        executeSpy
            .mockRejectedValueOnce(
                new Error("Database connection failed")
            )
            .mockResolvedValueOnce([
                {
                    affectedRows: 1,
                    insertId: 124
                },
                []
            ]);

        const result = await upsertInternships([
            mockInternship(),
            mockInternship({
                external_job_id: "102"
            })
        ]);

        expect(result.inserted).toBe(1);
        expect(result.updated).toBe(0);
        expect(result.failed).toBe(1);

        expect(result.errors[0].message).toBe(
            "Database connection failed"
        );

        expect(executeSpy).toHaveBeenCalledTimes(2);
    });
});

describe("closeMissingInternships", () => {
    let executeSpy;

    beforeEach(() => {
        executeSpy = jest
            .spyOn(pool, "execute")
            .mockResolvedValue([{ affectedRows: 0 }, []]);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("closes open listings missing from observed job IDs", async () => {
        executeSpy.mockResolvedValue([{ affectedRows: 2 }, []]);

        const result = await closeMissingInternships(
            "greenhouse",
            "enterpret",
            ["1001", "1002"]
        );

        expect(result).toEqual({ closed: 2 });

        const [query, values] = executeSpy.mock.calls[0];

        expect(query).toContain("listing_status = 'closed'");
        expect(query).toContain("external_job_id NOT IN (?, ?)");
        expect(query).toContain("source_platform = ?");
        expect(query).toContain("source_board = ?");

        expect(values).toEqual([
            "greenhouse",
            "enterpret",
            "1001",
            "1002"
        ]);
    });

    test("handles an empty observed ID list", async () => {
        executeSpy.mockResolvedValue([{ affectedRows: 3 }, []]);

        const result = await closeMissingInternships(
            "greenhouse",
            "enterpret",
            []
        );

        expect(result).toEqual({ closed: 3 });

        const [query, values] = executeSpy.mock.calls[0];

        expect(query).toContain("listing_status = 'closed'");
        expect(query).not.toContain("NOT IN");

        expect(values).toEqual([
            "greenhouse",
            "enterpret"
        ]);
    });

    test("rejects unsupported source platforms", async () => {
        await expect(
            closeMissingInternships("unsupported", "enterpret", [])
        ).rejects.toThrow(
            "A supported source platform is required"
        );

        expect(executeSpy).not.toHaveBeenCalled();
    });

    test("rejects an empty source board", async () => {
        await expect(
            closeMissingInternships("greenhouse", " ", [])
        ).rejects.toThrow(
            "A valid source board is required"
        );

        expect(executeSpy).not.toHaveBeenCalled();
    });

    test("rejects a non-array observed job ID value", async () => {
        await expect(
            closeMissingInternships("greenhouse", "enterpret", null)
        ).rejects.toThrow(
            "Observed job IDs must be provided as an array"
        );

        expect(executeSpy).not.toHaveBeenCalled();
    });

    test("rejects invalid observed job IDs", async () => {
        await expect(
            closeMissingInternships("greenhouse", "enterpret", ["1001", ""])
        ).rejects.toThrow(
            "Every observed job ID must be a non-empty string"
        );

        expect(executeSpy).not.toHaveBeenCalled();
    });

    test("removes duplicate observed job IDs", async () => {
        await closeMissingInternships(
            "greenhouse",
            "enterpret",
            ["1001", "1001", "1002"]
        );

        const [query, values] = executeSpy.mock.calls[0];

        expect(query).toContain("external_job_id NOT IN (?, ?)");

        expect(values).toEqual([
            "greenhouse",
            "enterpret",
            "1001",
            "1002"
        ]);
    });
});
