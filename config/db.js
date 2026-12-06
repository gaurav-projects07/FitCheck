
require("dotenv").config();

const mysql = require("mysql2/promise");

const database =
    process.env.NODE_ENV === "test"
        ? "fitcheck_test"
        : process.env.DB_NAME;

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: database,
    port: Number(process.env.DB_PORT) || 3306,

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

module.exports = pool;

