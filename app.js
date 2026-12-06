
const express = require("express");
const internshipRoutes = require("./routes/internshipRoutes");

const app = express();

// Request logging middleware
app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});

// Parse incoming JSON requests
app.use(express.json());

// Validate Content-Type for write requests
app.use((req, res, next) => {
    const methodsRequiringJson = ["POST", "PUT", "PATCH"];

    if (!methodsRequiringJson.includes(req.method)) {
        return next();
    }

    if (!req.is("application/json")) {
        return res.status(415).json({
            message: "Content-Type must be application/json"
        });
    }

    next();
});

// Internship routes
app.use("/api", internshipRoutes);

// Handle unknown routes
app.use((req, res) => {
    return res.status(404).json({
        message: "Route not found"
    });
});

// Central error-handling middleware
app.use((err, req, res, next) => {
    console.error("Error:", err);

    // Handle malformed JSON
    if (
        err instanceof SyntaxError &&
        err.status === 400 &&
        "body" in err
    ) {
        return res.status(400).json({
            message: "Invalid JSON format"
        });
    }

    // Handle unsupported media type
    if (err.status === 415) {
        return res.status(415).json({
            message: "Content-Type must be application/json"
        });
    }

    // Handle unexpected server errors
    const statusCode = err.statusCode || err.status || 500;

    return res.status(statusCode).json({
        message:
            statusCode >= 500
                ? "Internal Server Error"
                : err.message || "Request failed"
    });
});

module.exports = app;
