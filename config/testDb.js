require("dotenv").config();

const mysql = require("mysql2/promise");

const testPool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: "fitcheck_test",
    port: Number(process.env.DB_PORT) || 3306,

    // Allow MySQL 8 authentication for local development
    allowPublicKeyRetrieval: true,

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

module.exports = testPool;