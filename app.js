
const express = require("express");
const internshipRoutes = require("./routes/internshipRoutes");
const logger = require("./config/logger");
const errorHandler = require("./middleware/errorHandler");

const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");

const app = express();

// Request logging middleware
app.use((req, res, next) => {
    logger.info("Incoming request", {
        method: req.method,
        url: req.originalUrl
    });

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

// Swagger API documentation
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Internship routes
app.use("/api", internshipRoutes);

// Handle unknown routes
app.use((req, res) => {
    return res.status(404).json({
        message: "Route not found"
    });
});

// Centralized error handling
app.use(errorHandler);

module.exports = app;
