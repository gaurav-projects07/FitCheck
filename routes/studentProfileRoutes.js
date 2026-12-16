
const express = require("express");

const studentProfileController = require("../controllers/studentProfileController");
const authenticateToken = require("../middleware/authMiddleware");

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Student Profiles
 *   description: Manage authenticated students' academic profiles and preferences
 */

/**
 * @swagger
 * /api/profile:
 *   get:
 *     summary: Get the authenticated student's profile
 *     tags: [Student Profiles]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Student profile retrieved successfully
 *       401:
 *         description: Authentication token missing or invalid
 *       404:
 *         description: Student profile not found
 */
router.get(
    "/",
    authenticateToken,
    studentProfileController.getProfile
);

/**
 * @swagger
 * /api/profile:
 *   post:
 *     summary: Create the authenticated student's profile
 *     tags: [Student Profiles]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               university:
 *                 type: string
 *                 maxLength: 150
 *                 example: VIT-AP University
 *               degree:
 *                 type: string
 *                 maxLength: 100
 *                 example: B.Tech
 *               branch:
 *                 type: string
 *                 maxLength: 150
 *                 example: Computer Science and Engineering
 *               graduation_year:
 *                 type: integer
 *                 minimum: 2000
 *                 maximum: 2100
 *                 example: 2029
 *               cgpa:
 *                 type: number
 *                 minimum: 0
 *                 example: 9.74
 *               cgpa_scale:
 *                 type: number
 *                 enum: [4, 10]
 *                 example: 10
 *               skills:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: [C++, JavaScript, React, Node.js, MySQL]
 *               skills_confirmed:
 *                 type: boolean
 *                 example: true
 *               preferred_locations:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: [Bangalore, Hyderabad, Delhi NCR]
 *               preferred_work_modes:
 *                 type: array
 *                 items:
 *                   type: string
 *                   enum: [Remote, Hybrid, On-site]
 *                 example: [Remote, Hybrid]
 *               preferred_roles:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: [Software Engineering Intern, Backend Developer Intern]
 *     responses:
 *       201:
 *         description: Student profile created successfully
 *       400:
 *         description: Invalid profile data
 *       401:
 *         description: Authentication token missing or invalid
 *       409:
 *         description: Student profile already exists
 */
router.post(
    "/",
    authenticateToken,
    studentProfileController.createProfile
);

/**
 * @swagger
 * /api/profile:
 *   patch:
 *     summary: Update the authenticated student's profile
 *     tags: [Student Profiles]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             minProperties: 1
 *             properties:
 *               university:
 *                 type: string
 *                 maxLength: 150
 *               degree:
 *                 type: string
 *                 maxLength: 100
 *               branch:
 *                 type: string
 *                 maxLength: 150
 *               graduation_year:
 *                 type: integer
 *                 minimum: 2000
 *                 maximum: 2100
 *               cgpa:
 *                 type: number
 *                 minimum: 0
 *               cgpa_scale:
 *                 type: number
 *                 enum: [4, 10]
 *               skills:
 *                 type: array
 *                 items:
 *                   type: string
 *               skills_confirmed:
 *                 type: boolean
 *               preferred_locations:
 *                 type: array
 *                 items:
 *                   type: string
 *               preferred_work_modes:
 *                 type: array
 *                 items:
 *                   type: string
 *                   enum: [Remote, Hybrid, On-site]
 *               preferred_roles:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Student profile updated successfully
 *       400:
 *         description: Invalid profile data
 *       401:
 *         description: Authentication token missing or invalid
 *       404:
 *         description: Student profile not found
 */
router.patch(
    "/",
    authenticateToken,
    studentProfileController.updateProfile
);

module.exports = router;
