
require("dotenv").config();

const mysql = require("mysql2/promise");

const database =
    process.env.NODE_ENV === "test"
        ? "fitcheck_test"
        : process.env.DB_NAME;

const requiredVariables = [
    "DB_HOST",
    "DB_USER",
    "DB_PASSWORD"
];

const missingVariables = requiredVariables.filter(
    (variable) => !process.env[variable]
);

if (!database) {
    missingVariables.push("DB_NAME");
}

if (missingVariables.length > 0) {
    throw new Error(
        `Missing required database environment variables: ${missingVariables.join(", ")}`
    );
}

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database,
    port: Number(process.env.DB_PORT) || 3306,

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,

    ssl: process.env.DB_SSL === "true"
        ? {
            minVersion: "TLSv1.2"
        }
        : undefined,

    allowPublicKeyRetrieval: true
});

module.exports = pool;
