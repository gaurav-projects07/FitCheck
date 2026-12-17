
jest.mock("mysql2/promise", () => ({
    createConnection: jest.fn()
}));

jest.mock("../services/collectors/greenhouseCollector", () => ({
    fetchGreenhouseBoard: jest.fn()
}));

const mysql = require("mysql2/promise");

const {
    fetchGreenhouseBoard
} = require("../services/collectors/greenhouseCollector");

const {
    runGreenhousePreflight,
    validateLocalDatabase
} = require("../services/collectors/greenhousePreflight");

const greenhouseBoards = require("../services/collectors/greenhouseBoards");

describe("greenhousePreflight", () => {
    let mockDb;

    beforeEach(() => {
        jest.clearAllMocks();

        process.env.DB_HOST = "localhost";
        process.env.DB_NAME = "fitcheck";
        process.env.NODE_ENV = "development";
        process.env.DB_SSL = "false";

        mockDb = {
            execute: jest.fn().mockResolvedValue([
                [
                    {
                        external_job_id: "1001",
                        role: "Software Engineering Intern",
                        location: "Bengaluru, India"
                    },
                    {
                        external_job_id: "1002",
                        role: "Software Engineering Intern",
                        location: "New York, USA"
                    }
                ],
                []
            ]),
            end: jest.fn().mockResolvedValue(undefined)
        };

        mysql.createConnection.mockResolvedValue(mockDb);

        fetchGreenhouseBoard.mockImplementation(async board => ({
            boardFetchComplete: true,
            boardToken: board.boardToken,
            companyName: board.companyName,
            observedJobIds: ["1001", "1002"],
            internships: [
                {
                    company: board.companyName,
                    role: "Software Engineering Intern",
                    location: "Bengaluru, India",
                    external_job_id: "1001"
                },
                {
                    company: board.companyName,
                    role: "Software Engineering Intern",
                    location: "New York, USA",
                    external_job_id: "1002"
                }
            ]
        }));
    });

    afterAll(() => {
        delete process.env.DB_HOST;
        delete process.env.DB_NAME;
        delete process.env.DB_SSL;
        delete process.env.NODE_ENV;
    });

    describe("validateLocalDatabase", () => {
        test("allows the local development database", () => {
            expect(() => validateLocalDatabase()).not.toThrow();
        });

        test("rejects a non-local database host", () => {
            process.env.DB_HOST = "production.example.com";

            expect(() => validateLocalDatabase()).toThrow(
                "Preflight is restricted to the local fitcheck development database."
            );
        });

        test("rejects a database other than fitcheck", () => {
            process.env.DB_NAME = "fitcheck_test";

            expect(() => validateLocalDatabase()).toThrow(
                "Preflight is restricted to the local fitcheck development database."
            );
        });

        test("rejects test environment execution", () => {
            process.env.NODE_ENV = "test";

            expect(() => validateLocalDatabase()).toThrow(
                "Preflight is restricted to the local fitcheck development database."
            );
        });

        test("rejects SSL database connections", () => {
            process.env.DB_SSL = "true";

            expect(() => validateLocalDatabase()).toThrow(
                "Preflight is restricted to the local fitcheck development database."
            );
        });
    });

    describe("runGreenhousePreflight", () => {
        test("calculates closures using only India internship IDs", async () => {
            const summary = await runGreenhousePreflight();

            expect(summary.boardsChecked).toBe(
                greenhouseBoards.length
            );

            expect(summary.boardsFailed).toBe(0);

            expect(summary.indiaInternships).toBe(
                greenhouseBoards.length
            );

            expect(summary.existingOpen).toBe(
                greenhouseBoards.length * 2
            );

            expect(summary.wouldClose).toBe(
                greenhouseBoards.length
            );

            expect(summary.boardResults[0].eligibleJobIds).toBe(1);

            expect(
                summary.boardResults[0].listingsToClose
            ).toEqual([
                {
                    id: "1002",
                    role: "Software Engineering Intern",
                    location: "New York, USA"
                }
            ]);
        });

        test("marks a failed board fetch as closure skipped", async () => {
            fetchGreenhouseBoard.mockRejectedValueOnce(
                new Error("Greenhouse API unavailable")
            );

            const summary = await runGreenhousePreflight();

            expect(summary.boardsFailed).toBe(1);
            expect(summary.closureSkipped).toBe(1);

            expect(summary.boardResults[0]).toEqual(
                expect.objectContaining({
                    error: "Greenhouse API unavailable",
                    closureSkipped: true
                })
            );
        });

        test("rejects incomplete board responses", async () => {
            fetchGreenhouseBoard.mockResolvedValueOnce({
                boardFetchComplete: false,
                boardToken: greenhouseBoards[0].boardToken,
                internships: [],
                observedJobIds: []
            });

            const summary = await runGreenhousePreflight();

            expect(summary.boardsFailed).toBe(1);
            expect(summary.closureSkipped).toBe(1);
        });

        test("executes only SELECT queries", async () => {
            await runGreenhousePreflight();

            expect(mockDb.execute).toHaveBeenCalled();

            for (const [query] of mockDb.execute.mock.calls) {
                expect(query.trim()).toMatch(/^SELECT\b/i);
            }
        });

        test("closes the database connection after completion", async () => {
            await runGreenhousePreflight();

            expect(mockDb.end).toHaveBeenCalledTimes(1);
        });

        test("closes the database connection when a board fails", async () => {
            fetchGreenhouseBoard.mockRejectedValue(
                new Error("Greenhouse API unavailable")
            );

            await runGreenhousePreflight();

            expect(mockDb.end).toHaveBeenCalledTimes(1);
        });

        test("does not connect to the database when safety validation fails", async () => {
            process.env.DB_HOST = "production.example.com";

            await expect(
                runGreenhousePreflight()
            ).rejects.toThrow(
                "Preflight is restricted to the local fitcheck development database."
            );

            expect(mysql.createConnection).not.toHaveBeenCalled();
        });
    });
});
