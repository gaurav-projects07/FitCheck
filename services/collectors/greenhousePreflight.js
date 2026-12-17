
require("dotenv").config();

const mysql = require("mysql2/promise");

const greenhouseBoards = require("./greenhouseBoards");

const {
    fetchGreenhouseBoard
} = require("./greenhouseCollector");

const isIndiaLocation = (location) => {
    return /\b(india|bengaluru|bangalore|mumbai|pune|hyderabad|delhi|gurugram|gurgaon|noida|chennai|kolkata|kochi|ahmedabad)\b/i
        .test(location || "");
};

const validateLocalDatabase = () => {
    if (
        process.env.DB_HOST !== "localhost" ||
        process.env.DB_NAME !== "fitcheck" ||
        process.env.NODE_ENV === "test" ||
        process.env.DB_SSL === "true"
    ) {
        throw new Error(
            "Preflight is restricted to the local fitcheck development database."
        );
    }
};

const runGreenhousePreflight = async () => {
    validateLocalDatabase();

    const db = await mysql.createConnection({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT) || 3306,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        allowPublicKeyRetrieval: true
    });

    const summary = {
        mode: "READ ONLY - NO DATABASE CHANGES",
        closureEstimateAssumption:
            "All India-based internships are ingested successfully.",
        database: process.env.DB_NAME,
        boardsChecked: 0,
        boardsFailed: 0,
        internshipsFetched: 0,
        indiaInternships: 0,
        existingOpen: 0,
        wouldClose: 0,
        closureSkipped: 0,
        boardResults: []
    };

    try {
        for (const board of greenhouseBoards) {
            summary.boardsChecked++;

            try {
                const boardResult = await fetchGreenhouseBoard(board);

                if (
                    boardResult.boardFetchComplete !== true ||
                    !Array.isArray(boardResult.observedJobIds) ||
                    !Array.isArray(boardResult.internships)
                ) {
                    throw new Error(
                        "Board fetch was not confirmed complete"
                    );
                }

                const indiaJobs = boardResult.internships.filter(
                    job => isIndiaLocation(job.location)
                );

                const eligibleJobIds = [
                    ...new Set(
                        indiaJobs
                            .map(job => job.external_job_id)
                            .filter(id =>
                                typeof id === "string" && id.trim()
                            )
                            .map(id => id.trim())
                    )
                ];

                const [existingOpen] = await db.execute(
                    `SELECT
                        external_job_id,
                        role,
                        location
                     FROM internships
                     WHERE source_platform = ?
                       AND source_board = ?
                       AND listing_status = 'open'`,
                    ["greenhouse", boardResult.boardToken]
                );

                const eligibleIds = new Set(eligibleJobIds);

                const wouldClose = existingOpen.filter(
                    internship =>
                        !eligibleIds.has(
                            String(internship.external_job_id)
                        )
                );

                summary.internshipsFetched +=
                    boardResult.internships.length;

                summary.indiaInternships += indiaJobs.length;
                summary.existingOpen += existingOpen.length;
                summary.wouldClose += wouldClose.length;

                summary.boardResults.push({
                    company: board.companyName,
                    boardToken: boardResult.boardToken,
                    fetchedInternships: boardResult.internships.length,
                    indiaInternships: indiaJobs.length,
                    eligibleJobIds: eligibleJobIds.length,
                    existingOpen: existingOpen.length,
                    wouldClose: wouldClose.length,
                    closureSkipped: false,
                    listingsToClose: wouldClose.map(item => ({
                        id: item.external_job_id,
                        role: item.role,
                        location: item.location
                    }))
                });
            } catch (error) {
                summary.boardsFailed++;
                summary.closureSkipped++;

                summary.boardResults.push({
                    company: board.companyName,
                    boardToken: board.boardToken,
                    error: error.message,
                    closureSkipped: true
                });
            }
        }

        return summary;
    } finally {
        await db.end();
    }
};

if (require.main === module) {
    runGreenhousePreflight()
        .then(summary => {
            console.log("\nGREENHOUSE READ-ONLY PREFLIGHT\n");
            console.dir(summary, { depth: null });
            console.log("\nNo database records were modified.");
        })
        .catch(error => {
            console.error("\nPREFLIGHT FAILED:", error.message);
            process.exitCode = 1;
        });
}

module.exports = {
    runGreenhousePreflight,
    isIndiaLocation,
    validateLocalDatabase
};
