
const express = require("express");
const internshipController = require("../controllers/internshipController");
const eligibilityController = require("../controllers/eligibilityController");
const authenticateToken = require("../middleware/authMiddleware");
const requireAdmin = require("../middleware/adminMiddleware");

const router = express.Router();

/**
 * @swagger
 * /api/internships:
 *   get:
 *     summary: Get all internships
 *     description: Retrieve internships with pagination and sorting.
 *     tags: [Internships]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number.
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Number of internships per page.
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [newest, company, stipend]
 *           default: newest
 *         description: Sorting option.
 *     responses:
 *       200:
 *         description: Internships retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/InternshipListResponse'
 *       400:
 *         description: Invalid pagination or sorting parameters.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get("/internships", internshipController.getAllInternships);


/**
 * @swagger
 * /api/internships/{id}:
 *   get:
 *     summary: Get an internship by ID
 *     tags: [Internships]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Internship ID.
 *     responses:
 *       200:
 *         description: Internship retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Internship'
 *       400:
 *         description: Invalid internship ID.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Internship not found.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get("/internships/:id", internshipController.getInternshipById);


/**
 * @swagger
 * /api/internships/{id}/eligibility:
 *   get:
 *     summary: Check student eligibility for an internship
 *     description: Calculate eligibility using the authenticated student's profile and the internship's requirements.
 *     tags: [Eligibility]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Internship ID.
 *     responses:
 *       200:
 *         description: Eligibility calculated successfully.
 *       400:
 *         description: Invalid internship ID.
 *       401:
 *         description: Authentication token is missing or invalid.
 *       404:
 *         description: Internship or student profile not found.
 */
router.get(
    "/internships/:id/eligibility",
    authenticateToken,
    eligibilityController.checkEligibility
);


/**
 * @swagger
 * /api/search:
 *   get:
 *     summary: Search and filter internships
 *     description: Search internships using location, company, work mode, and stipend filters.
 *     tags: [Search]
 *     parameters:
 *       - in: query
 *         name: location
 *         schema:
 *           type: string
 *         description: Filter by exact internship location.
 *       - in: query
 *         name: company
 *         schema:
 *           type: string
 *         description: Filter by exact company name.
 *       - in: query
 *         name: work_mode
 *         schema:
 *           type: string
 *           enum: [Remote, Hybrid, On-site]
 *         description: Filter by work arrangement.
 *       - in: query
 *         name: stipend_type
 *         schema:
 *           type: string
 *           enum: [paid, unpaid]
 *         description: Filter paid or unpaid internships.
 *       - in: query
 *         name: min_stipend
 *         schema:
 *           type: number
 *           minimum: 0
 *         description: Minimum stipend amount.
 *       - in: query
 *         name: max_stipend
 *         schema:
 *           type: number
 *           minimum: 0
 *         description: Maximum stipend amount.
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number.
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Number of internships per page.
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [newest, company, stipend]
 *           default: newest
 *         description: Sorting option.
 *     responses:
 *       200:
 *         description: Search results retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/InternshipListResponse'
 *                 - type: object
 *                   properties:
 *                     filters:
 *                       type: object
 *                       properties:
 *                         location:
 *                           type: string
 *                           nullable: true
 *                         company:
 *                           type: string
 *                           nullable: true
 *                         work_mode:
 *                           type: string
 *                           nullable: true
 *                         stipend_type:
 *                           type: string
 *                           nullable: true
 *                         min_stipend:
 *                           type: number
 *                           nullable: true
 *                         max_stipend:
 *                           type: number
 *                           nullable: true
 *                     sortBy:
 *                       type: string
 *                       example: newest
 *       400:
 *         description: Invalid search, pagination, or sorting parameters.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get("/search", internshipController.searchInternships);


/**
 * @swagger
 * /api/internships:
 *   post:
 *     summary: Create a new internship
 *     tags: [Internships]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/InternshipInput'
 *     responses:
 *       201:
 *         description: Internship created successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/InternshipResponse'
 *       400:
 *         description: Invalid request body or field values.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post("/internships", authenticateToken, requireAdmin, internshipController.createInternship);


/**
 * @swagger
 * /api/internships/{id}:
 *   delete:
 *     summary: Delete an internship
 *     tags: [Internships]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Internship ID.
 *     responses:
 *       200:
 *         description: Internship deleted successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/InternshipResponse'
 *       400:
 *         description: Invalid internship ID.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Internship not found.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.delete("/internships/:id", authenticateToken, requireAdmin, internshipController.deleteInternship);


/**
 * @swagger
 * /api/internships/{id}:
 *   patch:
 *     summary: Update selected internship fields
 *     description: Update one or more fields without replacing the entire internship.
 *     tags: [Internships]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Internship ID.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/InternshipUpdate'
 *     responses:
 *       200:
 *         description: Internship updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/InternshipResponse'
 *       400:
 *         description: Invalid ID, request body, or field values.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Internship not found.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.patch("/internships/:id", authenticateToken, requireAdmin, internshipController.updateInternship);


/**
 * @swagger
 * /api/internships/{id}:
 *   put:
 *     summary: Replace an internship
 *     description: Replace the internship's required and optional field values.
 *     tags: [Internships]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Internship ID.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/InternshipInput'
 *     responses:
 *       200:
 *         description: Internship replaced successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/InternshipResponse'
 *       400:
 *         description: Invalid request body or field values.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Internship not found.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.put("/internships/:id", authenticateToken, requireAdmin, internshipController.replaceInternship);

module.exports = router;
