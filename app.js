
const express = require("express");
const cors = require("cors");

const internshipRoutes = require("./routes/internshipRoutes");
const authRoutes = require("./routes/authRoutes");
const studentProfileRoutes = require("./routes/studentProfileRoutes");
const applicationRoutes = require("./routes/applicationRoutes");
const logger = require("./config/logger");
const errorHandler = require("./middleware/errorHandler");

const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");

const app = express();

const allowedOrigins = [
    "http://localhost:5173",
    ...(process.env.CLIENT_URL
        ? process.env.CLIENT_URL.split(",").map((origin) => origin.trim())
        : [])
].filter(Boolean);

// Enable CORS for the frontend.
app.use(cors({
    origin(origin, callback) {
        // Allow requests without an Origin header (e.g. server-to-server).
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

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

// Authentication routes
app.use("/api/auth", authRoutes);

// Student profile routes
app.use("/api/profile", studentProfileRoutes);

// Application tracking routes
app.use("/api/applications", applicationRoutes);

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
