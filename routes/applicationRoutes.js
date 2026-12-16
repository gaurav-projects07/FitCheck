
const express = require("express");
const applicationController = require("../controllers/applicationController");
const authenticateToken = require("../middleware/authMiddleware");

const router = express.Router();

// All application routes require authentication.
router.use(authenticateToken);

// Retrieve all applications belonging to the logged-in user.
router.get("/", applicationController.getApplications);

// Retrieve one application.
router.get("/:id", applicationController.getApplication);

// Save an internship to the application tracker.
router.post("/", applicationController.createApplication);

// Update an application's status, notes or applied date.
router.patch("/:id", applicationController.updateApplication);

// Remove an application from the tracker.
router.delete("/:id", applicationController.deleteApplication);

module.exports = router;
