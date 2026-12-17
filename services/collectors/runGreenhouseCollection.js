
const greenhouseBoards = require("./greenhouseBoards");

const {
    fetchGreenhouseBoard
} = require("./greenhouseCollector");

const {
    upsertInternships,
    closeMissingInternships
} = require("./internshipIngestionService");

const isIndiaLocation = (location) => {
    return /\b(india|bengaluru|bangalore|mumbai|pune|hyderabad|delhi|gurugram|gurgaon|noida|chennai|kolkata|kochi|ahmedabad)\b/i
        .test(location || "");
};

const runGreenhouseCollection = async () => {
    const summary = {
        companiesChecked: 0,
        companiesFailed: 0,
        fetched: 0,
        filteredOut: 0,
        inserted: 0,
        updated: 0,
        failed: 0,
        closed: 0,
        closureSkipped: 0,
        companyResults: []
    };

    for (const board of greenhouseBoards) {
        summary.companiesChecked++;

        try {
            const boardResult = await fetchGreenhouseBoard(board);

            if (
                boardResult.boardFetchComplete !== true ||
                !Array.isArray(boardResult.internships) ||
                !Array.isArray(boardResult.observedJobIds)
            ) {
                throw new Error(
                    "Greenhouse board fetch was not confirmed complete"
                );
            }

            const indiaJobs = boardResult.internships.filter(job =>
                isIndiaLocation(job.location)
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

            summary.fetched += boardResult.internships.length;

            summary.filteredOut +=
                boardResult.internships.length - indiaJobs.length;

            const ingestionResult = await upsertInternships(indiaJobs);

            summary.inserted += ingestionResult.inserted;
            summary.updated += ingestionResult.updated;
            summary.failed += ingestionResult.failed;

            let closureResult = { closed: 0 };
            let closureSkipped = false;

            // Never close listings when any internship failed ingestion.
            if (ingestionResult.failed === 0) {
                closureResult = await closeMissingInternships(
                    "greenhouse",
                    boardResult.boardToken,
                    eligibleJobIds
                );

                summary.closed += closureResult.closed;
            } else {
                closureSkipped = true;
                summary.closureSkipped++;
            }

            summary.companyResults.push({
                company: board.companyName,
                fetched: boardResult.internships.length,
                indiaInternships: indiaJobs.length,
                inserted: ingestionResult.inserted,
                updated: ingestionResult.updated,
                failed: ingestionResult.failed,
                closed: closureResult.closed,
                closureSkipped,
                errors: ingestionResult.errors
            });
        } catch (error) {
            summary.companiesFailed++;
            summary.closureSkipped++;

            summary.companyResults.push({
                company: board.companyName,
                error: error.message,
                closureSkipped: true
            });
        }
    }

    return summary;
};

if (require.main === module) {
    const pool = require("../../config/db");

    runGreenhouseCollection()
        .then(summary => {
            console.log("\nGREENHOUSE COLLECTION SUMMARY\n");
            console.dir(summary, { depth: null });
        })
        .catch(error => {
            console.error("Collection failed:", error.message);
            process.exitCode = 1;
        })
        .finally(async () => {
            await pool.end();
        });
}

module.exports = {
    runGreenhouseCollection,
    isIndiaLocation
};