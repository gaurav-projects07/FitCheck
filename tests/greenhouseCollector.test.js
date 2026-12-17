
const {
    fetchGreenhouseBoard,
    classifyJobCategory,
    extractStipend
} = require("../services/collectors/greenhouseCollector");

const mockJob = (id, title = "Software Engineering Intern") => ({
    id,
    title,
    location: {
        name: "Bengaluru, India"
    },
    absolute_url: `https://boards.greenhouse.io/example/jobs/${id}`,
    content: "<p>Internship opportunity.</p>",
    updated_at: "2026-12-17T10:00:00Z"
});

const mockResponse = (jobs, options = {}) => ({
    ok: options.ok ?? true,
    status: options.status ?? 200,
    json: jest.fn().mockResolvedValue(
        options.body ?? { jobs }
    )
});

describe("fetchGreenhouseBoard", () => {
    beforeEach(() => {
        global.fetch = jest.fn();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("returns internships and observes IDs of all board jobs", async () => {
        global.fetch.mockResolvedValue(
            mockResponse([
                mockJob(101),
                mockJob(102, "Machine Learning Intern"),
                mockJob(103, "Software Engineer")
            ])
        );

        const result = await fetchGreenhouseBoard({
            boardToken: "example",
            companyName: "Example"
        });

        expect(result.boardFetchComplete).toBe(true);
        expect(result.boardToken).toBe("example");
        expect(result.companyName).toBe("Example");
        expect(result.internships).toHaveLength(2);
        expect(result.observedJobIds).toEqual([
            "101",
            "102",
            "103"
        ]);

        expect(result.internships[0]).toMatchObject({
            company: "Example",
            role: "Software Engineering Intern",
            job_category: "software_engineering",
            location: "Bengaluru, India",
            source_platform: "greenhouse",
            source_board: "example",
            external_job_id: "101",
            listing_status: "open"
        });

        expect(result.internships[0].application_url).toBe(
            "https://boards.greenhouse.io/example/jobs/101"
        );
    });

    test("accepts a successful empty board response", async () => {
        global.fetch.mockResolvedValue(mockResponse([]));

        const result = await fetchGreenhouseBoard({
            boardToken: "example",
            companyName: "Example"
        });

        expect(result.boardFetchComplete).toBe(true);
        expect(result.internships).toEqual([]);
        expect(result.observedJobIds).toEqual([]);
    });

    test("rejects a job without a valid ID", async () => {
        global.fetch.mockResolvedValue(
            mockResponse([
                mockJob(101),
                {
                    title: "Software Engineering Intern",
                    absolute_url: "https://example.com/job"
                }
            ])
        );

        await expect(
            fetchGreenhouseBoard({
                boardToken: "example",
                companyName: "Example"
            })
        ).rejects.toThrow(/valid ID/i);
    });

    test("rejects an unexpected API response", async () => {
        global.fetch.mockResolvedValue(
            mockResponse([], {
                body: {
                    data: []
                }
            })
        );

        await expect(
            fetchGreenhouseBoard({
                boardToken: "example",
                companyName: "Example"
            })
        ).rejects.toThrow(/unexpected response/i);
    });

    test("rejects an unsuccessful HTTP response", async () => {
        global.fetch.mockResolvedValue(
            mockResponse([], {
                ok: false,
                status: 500
            })
        );

        await expect(
            fetchGreenhouseBoard({
                boardToken: "example",
                companyName: "Example"
            })
        ).rejects.toThrow(/HTTP 500/i);
    });

    test("rejects an invalid board token", async () => {
        await expect(
            fetchGreenhouseBoard({
                boardToken: " ",
                companyName: "Example"
            })
        ).rejects.toThrow(/board token/i);

        expect(global.fetch).not.toHaveBeenCalled();
    });

    test("rejects an invalid company name", async () => {
        await expect(
            fetchGreenhouseBoard({
                boardToken: "example",
                companyName: " "
            })
        ).rejects.toThrow(/company name/i);

        expect(global.fetch).not.toHaveBeenCalled();
    });

    test("deduplicates observed job IDs", async () => {
        global.fetch.mockResolvedValue(
            mockResponse([
                mockJob(101),
                mockJob("101"),
                mockJob(102)
            ])
        );

        const result = await fetchGreenhouseBoard({
            boardToken: "example",
            companyName: "Example"
        });

        expect(result.observedJobIds).toEqual([
            "101",
            "102"
        ]);
    });
});

describe("classifyJobCategory", () => {
    test.each([
        ["Software Engineering Intern", "software_engineering"],
        ["Backend Developer Intern", "software_engineering"],
        ["Frontend Engineering Intern", "software_engineering"],
        ["Full Stack Developer Intern", "software_engineering"],
        ["DevOps Intern", "software_engineering"],

        ["Machine Learning Intern", "data_ai"],
        ["Data Science Intern", "data_ai"],
        ["AI Research Intern", "data_ai"],
        ["Data Engineer Intern", "data_ai"],

        ["Cybersecurity Intern", "cybersecurity"],
        ["Security Analyst Intern", "cybersecurity"],
        ["Penetration Testing Intern", "cybersecurity"],

        ["Robotics Intern", "hardware_embedded"],
        ["Embedded Systems Intern", "hardware_embedded"],
        ["Firmware Engineering Intern", "hardware_embedded"],
        ["Hardware Intern - Robotics & AI", "hardware_embedded"],
        ["Quality Check Intern - Hardware", "hardware_embedded"],

        ["UX Designer Intern", "product_design"],
        ["Product Design Intern", "product_design"],
        ["Product Designer Intern", "product_design"],

        ["Product Management Intern", "business_operations"],
        ["Inventory Management Intern", "business_operations"],
        ["HR Intern", "business_operations"],
        ["Marketing Intern", "business_operations"],
        ["Finance Intern", "business_operations"],
        ["Operations Management Intern", "business_operations"],

        ["Research Intern", "uncategorized"],
        ["Trainer Intern", "uncategorized"]
    ])("classifies %s as %s", (title, expectedCategory) => {
        expect(classifyJobCategory(title, "")).toBe(expectedCategory);
    });

    test("classifies a generic title using its description", () => {
        expect(
            classifyJobCategory(
                "Engineering Intern",
                "Work on machine learning models and deep learning systems."
            )
        ).toBe("data_ai");
    });

    test("does not let unrelated description keywords override a specific role", () => {
        expect(
            classifyJobCategory(
                "Trainer Intern",
                "Work with AI, machine learning, robotics and software systems."
            )
        ).toBe("uncategorized");

        expect(
            classifyJobCategory(
                "Inventory Management Intern",
                "Help maintain AI-powered inventory systems."
            )
        ).toBe("business_operations");
    });

    test("returns uncategorized for missing or unrelated information", () => {
        expect(classifyJobCategory("", "")).toBe("uncategorized");

        expect(
            classifyJobCategory(
                "Intern",
                "General internship opportunity."
            )
        ).toBe("uncategorized");
    });

    test("prioritizes specific technical categories over general software keywords", () => {
        expect(
            classifyJobCategory(
                "Machine Learning Software Engineering Intern",
                ""
            )
        ).toBe("data_ai");

        expect(
            classifyJobCategory(
                "Security Software Engineer Intern",
                ""
            )
        ).toBe("cybersecurity");
    });
});

describe("extractStipend", () => {
    test.each([
        ["INR symbol", "\u20B950,000 per month", 50000, "INR"],
        ["USD code", "USD 1,000 per month", 1000, "USD"],
        ["EUR symbol", "\u20AC1,000 per month", 1000, "EUR"],
        ["GBP symbol", "\u00A31,000 per month", 1000, "GBP"],
        ["JPY symbol", "\u00A5100,000 per month", 100000, "JPY"]
    ])("extracts %s correctly", (label, description, amount, currency) => {
        expect(extractStipend("Intern", description)).toEqual({
            stipend_amount: amount,
            stipend_currency: currency
        });
    });

    test.each([
        ["a stipend range", "\u20AC1,000 - \u20AC2,000 per month"],
        ["an hourly rate", "USD 25 per hour"],
        ["a weekly rate", "USD 500 per week"],
        ["a yearly rate", "USD 50,000 per year"],
        ["multiple distinct amounts", "USD 1,000 per month and EUR 900 per month"]
    ])("does not infer a single monthly stipend from %s", (label, description) => {
        expect(extractStipend("Intern", description)).toEqual({
            stipend_amount: null,
            stipend_currency: null
        });
    });

    test("recognizes unpaid internships", () => {
        expect(extractStipend("Intern", "This is an unpaid internship.")).toEqual({
            stipend_amount: 0,
            stipend_currency: null
        });
    });
});
