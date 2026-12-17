
const greenhouseBoards = require("./greenhouseBoards");

const {
    fetchGreenhouseBoard
} = require("./greenhouseCollector");

const isIndiaLocation = (location) => {
    return /\b(india|bengaluru|bangalore|mumbai|pune|hyderabad|delhi|gurugram|gurgaon|noida|chennai|kolkata|kochi|ahmedabad)\b/i
        .test(location || "");
};

const runGreenhouseCollection = async ({
    dryRun = false,
    closeMissing = true
} = {}) => {
    let upsertInternships;
    let closeMissingInternships;

    if (!dryRun) {
        ({
            upsertInternships,
            closeMissingInternships
        } = require("./internshipIngestionService"));
    }

    const summary = {
        dryRun,
        closuresEnabled: closeMissing && !dryRun,
        companiesChecked: 0,
        companiesFailed: 0,
        fetched: 0,
        filteredOut: 0,
        eligibleForIngestion: 0,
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

            summary.eligibleForIngestion += indiaJobs.length;

            let ingestionResult = {
                inserted: 0,
                updated: 0,
                failed: 0,
                errors: []
            };

            let closureResult = { closed: 0 };
            let closureSkipped = false;

            if (dryRun) {
                closureSkipped = true;
                summary.closureSkipped++;
            } else {
                ingestionResult = await upsertInternships(indiaJobs);

                summary.inserted += ingestionResult.inserted;
                summary.updated += ingestionResult.updated;
                summary.failed += ingestionResult.failed;

                if (ingestionResult.failed > 0) {
                    closureSkipped = true;
                    summary.closureSkipped++;
                } else if (!closeMissing) {
                    closureSkipped = true;
                    summary.closureSkipped++;
                } else {
                    closureResult = await closeMissingInternships(
                        "greenhouse",
                        boardResult.boardToken,
                        eligibleJobIds
                    );

                    summary.closed += closureResult.closed;
                }
            }

            summary.companyResults.push({
                company: board.companyName,
                fetched: boardResult.internships.length,
                indiaInternships: indiaJobs.length,
                eligibleForIngestion: indiaJobs.length,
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

const parseArguments = (args) => {
    const options = {
        dryRun: false,
        closeMissing: true
    };

    for (const arg of args) {
        if (arg === "--dry-run") {
            options.dryRun = true;
        } else if (arg === "--no-closures") {
            options.closeMissing = false;
        } else {
            throw new Error(`Unknown argument: ${arg}`);
        }
    }

    return options;
};

if (require.main === module) {
    const main = async () => {
        let pool;

        try {
            const options = parseArguments(process.argv.slice(2));

            if (!options.dryRun) {
                pool = require("../../config/db");
            }

            const summary = await runGreenhouseCollection(options);

            console.log("\nGREENHOUSE COLLECTION SUMMARY\n");
            console.dir(summary, { depth: null });
        } catch (error) {
            console.error("Collection failed:", error.message);
            process.exitCode = 1;
        } finally {
            if (pool) {
                await pool.end();
            }
        }
    };

    main();
}

module.exports = {
    runGreenhouseCollection,
    isIndiaLocation,
    parseArguments
};
