const winston = require("winston");
const path = require("path");
const fs = require("fs");

const logDirectory = path.join(__dirname, "..", "logs");

// Create the logs directory if it does not exist
fs.mkdirSync(logDirectory, { recursive: true });

const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || "info",

    format: winston.format.combine(
        winston.format.timestamp({
            format: "YYYY-MM-DD HH:mm:ss"
        }),
        winston.format.errors({ stack: true }),
        winston.format.json()
    ),

    transports: [
        // Display logs in the terminal
        new winston.transports.Console(),

        // Store all logs
        new winston.transports.File({
            filename: path.join(logDirectory, "combined.log")
        }),

        // Store error logs separately
        new winston.transports.File({
            filename: path.join(logDirectory, "error.log"),
            level: "error"
        })
    ]
});

module.exports = logger;
