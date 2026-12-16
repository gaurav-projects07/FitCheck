
const fs = require("fs");
const path = require("path");

const pool = require("../config/db");

const migrationsDirectory = path.join(__dirname, "migrations");

async function runMigrations() {
    let connection;

    try {
        connection = await pool.getConnection();

        console.log("Connected to database successfully.");

        // Create migration tracking table if it does not exist.
        await connection.query(`
            CREATE TABLE IF NOT EXISTS schema_migrations (
                version VARCHAR(255) NOT NULL PRIMARY KEY,
                applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Read and sort migration files.
        const migrationFiles = fs
            .readdirSync(migrationsDirectory)
            .filter((file) => /^\d+_.+\.sql$/.test(file))
            .sort();

        // Find migrations that have already been applied.
        const [appliedMigrations] = await connection.query(
            "SELECT version FROM schema_migrations"
        );

        const appliedVersions = new Set(
            appliedMigrations.map((migration) => migration.version)
        );

        let migrationsRun = 0;

        for (const file of migrationFiles) {
            if (appliedVersions.has(file)) {
                console.log(`Skipping already applied migration: ${file}`);
                continue;
            }

            console.log(`Running migration: ${file}`);

            const migrationPath = path.join(migrationsDirectory, file);
            const migrationSQL = fs.readFileSync(
                migrationPath,
                "utf8"
            );

            // Split the migration into individual SQL statements.
            const statements = migrationSQL
                .split(";")
                .map((statement) => statement.trim())
                .filter((statement) => statement.length > 0);

            // Execute each statement separately.
            for (const statement of statements) {
                await connection.query(statement);
            }

            // Record migration only after all statements succeed.
            await connection.execute(
                "INSERT INTO schema_migrations (version) VALUES (?)",
                [file]
            );

            console.log(`Successfully applied: ${file}`);
            migrationsRun++;
        }

        if (migrationsRun === 0) {
            console.log("Database is already up to date.");
        } else {
            console.log(
                `Successfully applied ${migrationsRun} migration(s).`
            );
        }
    } catch (error) {
        console.error("Migration failed:", error.message);
        process.exitCode = 1;
    } finally {
        if (connection) {
            connection.release();
        }

        await pool.end();
    }
}

runMigrations();
