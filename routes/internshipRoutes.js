
const express = require("express");
const internshipController = require("../controllers/internshipController");

const router = express.Router();

router.get("/internships", internshipController.getAllInternships);
router.get("/internships/:id", internshipController.getInternshipById);

router.get("/search", internshipController.searchInternships);

router.post("/internships", internshipController.createInternship);
router.delete("/internships/:id", internshipController.deleteInternship);
router.patch("/internships/:id", internshipController.updateInternship);
router.put("/internships/:id", internshipController.replaceInternship);

module.exports = router;
