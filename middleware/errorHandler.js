
const logger = require("../config/logger");

const errorHandler = (err, req, res, next) => {
    // If the response has already started, delegate to Express
    if (res.headersSent) {
        return next(err);
    }

    let statusCode = Number(err.statusCode || err.status) || 500;
    let message = "Internal Server Error";

    // Handle malformed JSON
    if (
        err instanceof SyntaxError &&
        err.status === 400 &&
        "body" in err
    ) {
        statusCode = 400;
        message = "Invalid JSON format";
    }

    // Handle unsupported media type
    else if (statusCode === 415) {
        message = "Content-Type must be application/json";
    }

    // Handle common MySQL errors
    else if (err.code === "ER_DUP_ENTRY") {
        statusCode = 409;
        message = "A record with these details already exists";
    }

    else if (err.code === "ER_NO_REFERENCED_ROW_2") {
        statusCode = 400;
        message = "Referenced record does not exist";
    }

    else if (
        err.code === "ECONNREFUSED" ||
        err.code === "PROTOCOL_CONNECTION_LOST" ||
        err.code === "ETIMEDOUT"
    ) {
        statusCode = 503;
        message = "Database service temporarily unavailable";
    }

    // Preserve safe client-error messages
    else if (statusCode >= 400 && statusCode < 500) {
        message = err.message || "Request failed";
    }

    // Prevent invalid status codes
    if (!Number.isInteger(statusCode) || statusCode < 400 || statusCode > 599) {
        statusCode = 500;
        message = "Internal Server Error";
    }

    // Log the full error internally
    logger.error("Request error", {
        method: req.method,
        url: req.originalUrl,
        statusCode,
        errorCode: err.code,
        message: err.message,
        stack: err.stack
    });

    return res.status(statusCode).json({
        message
    });
};

module.exports = errorHandler;
