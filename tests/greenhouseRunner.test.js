
jest.mock("../services/collectors/greenhouseCollector", () => ({
    fetchGreenhouseBoard: jest.fn()
}));

jest.mock("../services/collectors/internshipIngestionService", () => ({
    upsertInternships: jest.fn(),
    closeMissingInternships: jest.fn()
}));

const {
    fetchGreenhouseBoard
} = require("../services/collectors/greenhouseCollector");

const {
    upsertInternships,
    closeMissingInternships
} = require("../services/collectors/internshipIngestionService");

const {
    runGreenhouseCollection
} = require("../services/collectors/runGreenhouseCollection");

const createBoardResult = (overrides = {}) => ({
    boardFetchComplete: true,
    boardToken: "enterpret",
    companyName: "Enterpret",
    observedJobIds: ["1001", "1002", "1003"],
    internships: [
        {
            company: "Enterpret",
            role: "Software Engineering Intern",
            location: "Bengaluru, India",
            external_job_id: "1001"
        },
        {
            company: "Enterpret",
            role: "Software Engineering Intern",
            location: "New York, USA",
            external_job_id: "1002"
        }
    ],
    ...overrides
});

describe("runGreenhouseCollection", () => {
    beforeEach(() => {
        jest.clearAllMocks();

        fetchGreenhouseBoard.mockResolvedValue(
            createBoardResult()
        );

        upsertInternships.mockResolvedValue({
            inserted: 1,
            updated: 0,
            failed: 0,
            errors: []
        });

        closeMissingInternships.mockResolvedValue({
            closed: 2
        });
    });

    test("ingests India internships and closes listings outside the eligible India set", async () => {
        const summary = await runGreenhouseCollection();

        expect(fetchGreenhouseBoard).toHaveBeenCalledTimes(6);

        expect(upsertInternships).toHaveBeenCalledWith([
            expect.objectContaining({
                role: "Software Engineering Intern",
                location: "Bengaluru, India"
            })
        ]);

        expect(closeMissingInternships).toHaveBeenCalledWith(
            "greenhouse",
            "enterpret",
            ["1001"]
        );

        expect(summary.closed).toBe(12);
        expect(summary.failed).toBe(0);
    });

    test("skips closure when internship ingestion fails", async () => {
        upsertInternships.mockResolvedValue({
            inserted: 0,
            updated: 0,
            failed: 1,
            errors: [
                {
                    company: "Enterpret",
                    role: "Software Engineering Intern",
                    message: "Database error"
                }
            ]
        });

        const summary = await runGreenhouseCollection();

        expect(closeMissingInternships).not.toHaveBeenCalled();

        expect(summary.failed).toBe(6);
        expect(summary.closed).toBe(0);
        expect(summary.closureSkipped).toBe(6);
    });

    test("skips ingestion and closure when board fetch is incomplete", async () => {
        fetchGreenhouseBoard.mockResolvedValue(
            createBoardResult({
                boardFetchComplete: false
            })
        );

        const summary = await runGreenhouseCollection();

        expect(upsertInternships).not.toHaveBeenCalled();
        expect(closeMissingInternships).not.toHaveBeenCalled();

        expect(summary.companiesFailed).toBe(6);
        expect(summary.closed).toBe(0);
        expect(summary.closureSkipped).toBe(6);
    });

    test("skips closure when board fetch fails", async () => {
        fetchGreenhouseBoard.mockRejectedValue(
            new Error("Greenhouse API unavailable")
        );

        const summary = await runGreenhouseCollection();

        expect(upsertInternships).not.toHaveBeenCalled();
        expect(closeMissingInternships).not.toHaveBeenCalled();

        expect(summary.companiesFailed).toBe(6);
        expect(summary.closed).toBe(0);
        expect(summary.closureSkipped).toBe(6);
    });

    test("allows closure after a successful empty board response", async () => {
        fetchGreenhouseBoard.mockResolvedValue(
            createBoardResult({
                observedJobIds: [],
                internships: []
            })
        );

        upsertInternships.mockResolvedValue({
            inserted: 0,
            updated: 0,
            failed: 0,
            errors: []
        });

        const summary = await runGreenhouseCollection();

        expect(upsertInternships).toHaveBeenCalledWith([]);

        expect(closeMissingInternships).toHaveBeenCalledWith(
            "greenhouse",
            "enterpret",
            []
        );

        expect(summary.closed).toBe(12);
        expect(summary.failed).toBe(0);
    });
});
