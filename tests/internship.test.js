
const request = require("supertest");
const app = require("../app");

const jwt = require("jsonwebtoken");

const adminToken = jwt.sign(
    {
        id: 1,
        email: "admin-test@fitcheck.test",
        role: "admin"
    },
    process.env.JWT_SECRET,
    {
        algorithm: "HS256",
        expiresIn: "1h"
    }
);

const adminRequest = (method, path) =>
    request(app)[method](path).set(
        "Authorization",
        `Bearer ${adminToken}`
    );


// Verify that student accounts cannot manage internships.
const studentToken = jwt.sign(
    {
        id: 2,
        email: "student-test@fitcheck.test",
        role: "student"
    },
    process.env.JWT_SECRET,
    {
        algorithm: "HS256",
        expiresIn: "1h"
    }
);

const studentRequest = (method, path) =>
    request(app)[method](path).set(
        "Authorization",
        `Bearer ${studentToken}`
    );

describe("Internship admin authorization", () => {

    test("should reject unauthenticated internship creation", async () => {
        const response = await request(app)
            .post("/api/internships")
            .send({
                company: "Amazon",
                role: "SDE Intern",
                location: "Bangalore"
            });

        expect(response.statusCode).toBe(401);
    });

    test("should reject students creating internships", async () => {
        const response = await studentRequest("post", "/api/internships")
            .send({
                company: "Amazon",
                role: "SDE Intern",
                location: "Bangalore"
            });

        expect(response.statusCode).toBe(403);
    });

    test("should reject students updating internships", async () => {
        const response = await studentRequest("patch", "/api/internships/1")
            .send({
                location: "Delhi"
            });

        expect(response.statusCode).toBe(403);
    });

    test("should reject students replacing internships", async () => {
        const response = await studentRequest("put", "/api/internships/1")
            .send({
                company: "Amazon",
                role: "SDE Intern",
                location: "Delhi"
            });

        expect(response.statusCode).toBe(403);
    });

    test("should reject students deleting internships", async () => {
        const response = await studentRequest("delete", "/api/internships/1");

        expect(response.statusCode).toBe(403);
    });

});
// Test GET all internships with pagination
describe("GET /api/internships", () => {

    test("should return all internships with pagination metadata", async () => {
        const response = await request(app)
            .get("/api/internships");

        expect(response.statusCode).toBe(200);

        expect(response.body.internships).toHaveLength(2);
        expect(response.body.total).toBe(2);
        expect(response.body.page).toBe(1);
        expect(response.body.limit).toBe(10);
        expect(response.body.totalPages).toBe(1);

        expect(response.body.internships[0]).toMatchObject({
            id: 1,
            company: "Google",
            role: "Software Engineering Intern",
            location: "Bangalore"
        });
    });

    test("should return the requested page and limit", async () => {
        const response = await request(app)
            .get("/api/internships?page=1&limit=1");

        expect(response.statusCode).toBe(200);
        expect(response.body.internships).toHaveLength(1);
        expect(response.body.page).toBe(1);
        expect(response.body.limit).toBe(1);
        expect(response.body.total).toBe(2);
        expect(response.body.totalPages).toBe(2);
    });

    test("should return 400 for an invalid page", async () => {
        const response = await request(app)
            .get("/api/internships?page=0");

        expect(response.statusCode).toBe(400);
    });

    test("should return 400 if limit exceeds 100", async () => {
        const response = await request(app)
            .get("/api/internships?limit=200");

        expect(response.statusCode).toBe(400);
    });

});


// Test GET all internships sorting
describe("GET /api/internships sorting", () => {

    test("should sort internships by newest by default", async () => {
        const response = await request(app)
            .get("/api/internships");

        expect(response.statusCode).toBe(200);
        expect(response.body.internships[0].id).toBe(1);
        expect(response.body.internships[1].id).toBe(2);
    });

    test("should sort internships by company name A-Z", async () => {
        const response = await request(app)
            .get("/api/internships?sortBy=company");

        expect(response.statusCode).toBe(200);

        const companies = response.body.internships.map(
            internship => internship.company
        );

        expect(companies).toEqual(["Google", "Microsoft"]);
    });

    test("should sort internships by highest stipend first", async () => {

        await adminRequest("post", "/api/internships")
            .send({
                company: "Amazon",
                role: "SDE Intern",
                location: "Delhi",
                stipend_amount: 50000
            });

        await adminRequest("post", "/api/internships")
            .send({
                company: "Adobe",
                role: "Software Intern",
                location: "Noida",
                stipend_amount: 80000
            });

        const response = await request(app)
            .get("/api/internships?sortBy=stipend");

        expect(response.statusCode).toBe(200);

        expect(response.body.internships[0].company).toBe("Adobe");
        expect(Number(response.body.internships[0].stipend_amount)).toBe(80000);

        expect(response.body.internships[1].company).toBe("Amazon");
        expect(Number(response.body.internships[1].stipend_amount)).toBe(50000);
    });

    test("should return 400 for an invalid sorting option", async () => {
        const response = await request(app)
            .get("/api/internships?sortBy=invalid");

        expect(response.statusCode).toBe(400);

        expect(response.body.message).toContain("Invalid sortBy value");
    });

});


// Test GET internship by ID
describe("GET /api/internships/:id", () => {

    test("should return 404 if internship does not exist", async () => {
        const response = await request(app)
            .get("/api/internships/999");

        expect(response.statusCode).toBe(404);

        expect(response.body).toEqual({
            message: "Internship not found"
        });
    });

    test("should return 400 for an invalid internship ID", async () => {
        const response = await request(app)
            .get("/api/internships/abc");

        expect(response.statusCode).toBe(400);

        expect(response.body).toEqual({
            message: "Invalid internship ID"
        });
    });

});


// Test GET search with pagination
describe("GET /api/search", () => {

    test("should search internships by company", async () => {
        const response = await request(app)
            .get("/api/search?company=Google");

        expect(response.statusCode).toBe(200);
        expect(response.body.internships).toHaveLength(1);
        expect(response.body.internships[0].company).toBe("Google");
        expect(response.body.total).toBe(1);
    });

    test("should search internships by location", async () => {
        const response = await request(app)
            .get("/api/search?location=Bangalore");

        expect(response.statusCode).toBe(200);
        expect(response.body.internships).toHaveLength(1);
        expect(response.body.internships[0].location).toBe("Bangalore");
    });

    test("should search internships using both company and location", async () => {
        const response = await request(app)
            .get("/api/search?company=Google&location=Bangalore");

        expect(response.statusCode).toBe(200);
        expect(response.body.internships).toHaveLength(1);
        expect(response.body.internships[0].company).toBe("Google");
        expect(response.body.internships[0].location).toBe("Bangalore");
    });

    test("should return all internships when no filters are provided", async () => {
        const response = await request(app)
            .get("/api/search");

        expect(response.statusCode).toBe(200);
        expect(response.body.internships).toHaveLength(2);
        expect(response.body.total).toBe(2);
    });

    test("should paginate search results", async () => {
        const response = await request(app)
            .get("/api/search?page=1&limit=1");

        expect(response.statusCode).toBe(200);
        expect(response.body.internships).toHaveLength(1);
        expect(response.body.page).toBe(1);
        expect(response.body.limit).toBe(1);
        expect(response.body.total).toBe(2);
        expect(response.body.totalPages).toBe(2);
    });

    test("should return 400 for an invalid search page", async () => {
        const response = await request(app)
            .get("/api/search?page=0");

        expect(response.statusCode).toBe(400);
    });

});


// Test advanced internship search filters
describe("GET /api/search advanced filters", () => {

    test("should filter only paid internships", async () => {
        const response = await request(app)
            .get("/api/search?stipend_type=paid");

        expect(response.statusCode).toBe(200);

        expect(
            response.body.internships.every(
                internship => Number(internship.stipend_amount) > 0
            )
        ).toBe(true);
    });

    test("should filter unpaid internships", async () => {
        const response = await request(app)
            .get("/api/search?stipend_type=unpaid");

        expect(response.statusCode).toBe(200);

        expect(
            response.body.internships.every(
                internship =>
                    internship.stipend_amount === null ||
                    Number(internship.stipend_amount) === 0
            )
        ).toBe(true);
    });

    test("should filter internships by minimum stipend", async () => {
        await adminRequest("post", "/api/internships")
            .send({
                company: "Amazon",
                role: "SDE Intern",
                location: "Delhi",
                stipend_amount: 30000
            });

        const response = await request(app)
            .get("/api/search?min_stipend=20000");

        expect(response.statusCode).toBe(200);
        expect(response.body.internships).toHaveLength(1);
        expect(response.body.internships[0].company).toBe("Amazon");
    });

    test("should filter internships by maximum stipend", async () => {
        await adminRequest("post", "/api/internships")
            .send({
                company: "Amazon",
                role: "SDE Intern",
                location: "Delhi",
                stipend_amount: 10000
            });

        await adminRequest("post", "/api/internships")
            .send({
                company: "Adobe",
                role: "Software Intern",
                location: "Noida",
                stipend_amount: 30000
            });

        const response = await request(app)
            .get("/api/search?max_stipend=20000");

        expect(response.statusCode).toBe(200);
        expect(response.body.internships).toHaveLength(1);
        expect(response.body.internships[0].company).toBe("Amazon");

        expect(
            Number(response.body.internships[0].stipend_amount)
        ).toBe(10000);
    });

    test("should filter internships within a stipend range", async () => {
        await adminRequest("post", "/api/internships")
            .send({
                company: "Amazon",
                role: "SDE Intern",
                location: "Delhi",
                stipend_amount: 15000
            });

        await adminRequest("post", "/api/internships")
            .send({
                company: "Adobe",
                role: "Software Intern",
                location: "Noida",
                stipend_amount: 30000
            });

        const response = await request(app)
            .get("/api/search?min_stipend=10000&max_stipend=20000");

        expect(response.statusCode).toBe(200);
        expect(response.body.internships).toHaveLength(1);
        expect(response.body.internships[0].company).toBe("Amazon");
    });

    test("should reject an invalid stipend type", async () => {
        const response = await request(app)
            .get("/api/search?stipend_type=unknown");

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "stipend_type must be paid or unpaid"
        );
    });

    test("should reject minimum stipend greater than maximum stipend", async () => {
        const response = await request(app)
            .get("/api/search?min_stipend=30000&max_stipend=10000");

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "min_stipend cannot be greater than max_stipend"
        );
    });

    test("should reject a non-numeric minimum stipend", async () => {
        const response = await request(app)
            .get("/api/search?min_stipend=abc");

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "min_stipend must be a non-negative number"
        );
    });

    test("should reject a negative maximum stipend", async () => {
        const response = await request(app)
            .get("/api/search?max_stipend=-100");

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "max_stipend must be a non-negative number"
        );
    });

    test("should reject an empty minimum stipend", async () => {
        const response = await request(app)
            .get("/api/search?min_stipend=");

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "min_stipend must be a non-negative number"
        );
    });

});


// Test POST - Create internship
describe("POST /api/internships", () => {

    test("should create a new internship", async () => {
        const response = await adminRequest("post", "/api/internships")
            .send({
                company: "Amazon",
                role: "SDE Intern",
                location: "Delhi"
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.message).toBe(
            "Internship created successfully!"
        );
        expect(response.body.internship.company).toBe("Amazon");
    });

    test("should reject missing required fields", async () => {
        const response = await adminRequest("post", "/api/internships")
            .send({
                company: "Amazon"
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "Company, role and location must be valid non-empty strings"
        );
    });

    test("should reject invalid optional fields", async () => {
        const response = await adminRequest("post", "/api/internships")
            .send({
                company: "Amazon",
                role: "SDE Intern",
                location: "Delhi",
                work_mode: "Invalid"
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "work_mode must be Remote, Hybrid or On-site"
        );
    });

    test("should trim extra spaces from company name", async () => {
        const response = await adminRequest("post", "/api/internships")
            .send({
                company: "  Amazon  ",
                role: "SDE Intern",
                location: "Delhi"
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.internship.company).toBe("Amazon");
    });

    test("should trim extra spaces from role", async () => {
        const response = await adminRequest("post", "/api/internships")
            .send({
                company: "Amazon",
                role: "  SDE Intern  ",
                location: "Delhi"
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.internship.role).toBe("SDE Intern");
    });

    test("should trim extra spaces from location", async () => {
        const response = await adminRequest("post", "/api/internships")
            .send({
                company: "Amazon",
                role: "SDE Intern",
                location: "  Delhi  "
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.internship.location).toBe("Delhi");
    });

});


// Test PATCH - Update selected internship fields
describe("PATCH /api/internships/:id", () => {

    test("should update selected internship fields successfully", async () => {
        const updates = {
            location: "Delhi"
        };

        const response = await adminRequest("patch", "/api/internships/1")
            .send(updates);

        expect(response.statusCode).toBe(200);

        expect(response.body.message).toBe(
            "Internship updated successfully!"
        );

        expect(response.body.internship).toMatchObject({
            id: 1,
            company: "Google",
            role: "Software Engineering Intern",
            location: "Delhi"
        });
    });

    test("should return 400 if no fields are provided", async () => {
        const response = await adminRequest("patch", "/api/internships/1")
            .send({});

        expect(response.statusCode).toBe(400);

        expect(response.body).toEqual({
            message: "At least one field is required"
        });
    });

    test("should return 400 if an updated field is empty", async () => {
        const response = await adminRequest("patch", "/api/internships/1")
            .send({
                company: "   "
            });

        expect(response.statusCode).toBe(400);

        expect(response.body).toEqual({
            message: "company must be a valid non-empty string"
        });
    });

    test("should return 400 if an unknown field is provided", async () => {
        const response = await adminRequest("patch", "/api/internships/1")
            .send({
                salary: 50000
            });

        expect(response.statusCode).toBe(400);

        expect(response.body).toEqual({
            message: "Invalid field(s): salary"
        });
    });

    test("should return 404 if internship does not exist", async () => {
        const response = await adminRequest("patch", "/api/internships/999")
            .send({
                location: "Delhi"
            });

        expect(response.statusCode).toBe(404);

        expect(response.body).toEqual({
            message: "Internship not found"
        });
    });

    test("should trim extra spaces from company name", async () => {
        const response = await adminRequest("patch", "/api/internships/1")
            .send({
                company: "  Google  "
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.internship.company).toBe("Google");
    });

    test("should trim extra spaces from role", async () => {
        const response = await adminRequest("patch", "/api/internships/1")
            .send({
                role: "  Software Engineer Intern  "
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.internship.role).toBe(
            "Software Engineer Intern"
        );
    });

    test("should trim extra spaces from location", async () => {
        const response = await adminRequest("patch", "/api/internships/1")
            .send({
                location: "  Delhi  "
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.internship.location).toBe("Delhi");
    });

});


// Test PUT - Replace entire internship

describe("PUT /api/internships/:id", () => {

    test("should replace an internship successfully", async () => {
        const replacement = {
            company: "Amazon",
            role: "Backend Developer Intern",
            location: "Delhi"
        };

        const response = await adminRequest("put", "/api/internships/2")
            .send(replacement);

        expect(response.statusCode).toBe(200);

        expect(response.body.message).toBe(
            "Internship replaced successfully!"
        );

        expect(response.body.internship).toMatchObject({
            id: 2,
            company: "Amazon",
            role: "Backend Developer Intern",
            location: "Delhi"
        });
    });

    test("should return 400 if required fields are missing", async () => {
        const incompleteReplacement = {
            company: "Amazon",
            location: "Delhi"
        };

        const response = await adminRequest("put", "/api/internships/2")
            .send(incompleteReplacement);

        expect(response.statusCode).toBe(400);

        expect(response.body).toEqual({
            message: "Company, role and location must be valid non-empty strings"
        });
    });

    test("should return 404 if internship does not exist", async () => {
        const replacement = {
            company: "Amazon",
            role: "SDE Intern",
            location: "Delhi"
        };

        const response = await adminRequest("put", "/api/internships/999")
            .send(replacement);

        expect(response.statusCode).toBe(404);

        expect(response.body).toEqual({
            message: "Internship not found"
        });
    });

    test("should trim extra spaces from company name", async () => {
        const response = await adminRequest("put", "/api/internships/1")
            .send({
                company: "  Amazon  ",
                role: "SDE Intern",
                location: "Delhi"
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.internship.company).toBe("Amazon");
    });

    test("should trim extra spaces from role", async () => {
        const response = await adminRequest("put", "/api/internships/1")
            .send({
                company: "Amazon",
                role: "  SDE Intern  ",
                location: "Delhi"
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.internship.role).toBe("SDE Intern");
    });

    test("should trim extra spaces from location", async () => {
        const response = await adminRequest("put", "/api/internships/1")
            .send({
                company: "Amazon",
                role: "SDE Intern",
                location: "  Delhi  "
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.internship.location).toBe("Delhi");
    });

});



// Test DELETE - Delete internship

const deleteInternship = async (req, res) => {
    const internshipId = validateInternshipId(req.params.id);

    // Validate internship ID
    if (!internshipId) {
        return res.status(400).json({
            message: "Invalid internship ID"
        });
    }

    // Check whether the internship exists
    const existingInternship =
        await internshipService.getInternshipById(internshipId);

    if (!existingInternship) {
        return res.status(404).json({
            message: "Internship not found"
        });
    }

    // Delete the internship
    await internshipService.deleteInternship(internshipId);

    return res.status(200).json({
        message: "Internship deleted successfully!",
        internship: existingInternship
    });
};
// Test DELETE - Delete internship
describe("DELETE /api/internships/:id", () => {

    test("should delete an internship successfully", async () => {
        const response = await adminRequest("delete", "/api/internships/1");

        expect(response.statusCode).toBe(200);

        expect(response.body.message).toBe(
            "Internship deleted successfully!"
        );

        expect(response.body.internship).toMatchObject({
            id: 1,
            company: "Google"
        });
    });

    test("should return 400 for an invalid internship ID", async () => {
        const response = await adminRequest("delete", "/api/internships/abc");

        expect(response.statusCode).toBe(400);

        expect(response.body).toEqual({
            message: "Invalid internship ID"
        });
    });

    test("should return 404 if internship does not exist", async () => {
        const response = await adminRequest("delete", "/api/internships/999");

        expect(response.statusCode).toBe(404);

        expect(response.body).toEqual({
            message: "Internship not found"
        });
    });

    test("should return 404 when retrieving a deleted internship", async () => {
        await adminRequest("delete", "/api/internships/1");

        const response = await request(app)
            .get("/api/internships/1");

        expect(response.statusCode).toBe(404);

        expect(response.body).toEqual({
            message: "Internship not found"
        });
    });

});



// Test GET search response metadata
describe("GET /api/search response metadata", () => {

    test("should return the applied filters", async () => {
        const response = await request(app)
            .get("/api/search?location=Delhi&company=Google&min_stipend=10000");

        expect(response.statusCode).toBe(200);

        expect(response.body.filters).toEqual({
            location: "Delhi",
            company: "Google",
            work_mode: null,
            stipend_type: null,
            min_stipend: 10000,
            max_stipend: null
        });
    });

    test("should return null for unspecified filters", async () => {
        const response = await request(app)
            .get("/api/search");

        expect(response.statusCode).toBe(200);

        expect(response.body.filters).toEqual({
            location: null,
            company: null,
            work_mode: null,
            stipend_type: null,
            min_stipend: null,
            max_stipend: null
        });
    });

    test("should return the selected sorting option", async () => {
        const response = await request(app)
            .get("/api/search?sortBy=company");

        expect(response.statusCode).toBe(200);
        expect(response.body.sortBy).toBe("company");
    });

});

// API Error Handling Tests
describe("API error handling", () => {

    test("should return 400 for malformed JSON", async () => {
        const response = await adminRequest("post", "/api/internships")
            .set("Content-Type", "application/json")
            .send('{"company": "Google"');

        expect(response.statusCode).toBe(400);

        expect(response.body).toEqual({
            message: "Invalid JSON format"
        });
    });

    test("should return 415 for unsupported content type", async () => {
        const response = await adminRequest("post", "/api/internships")
            .set("Content-Type", "text/plain")
            .send("company=Google");

        expect(response.statusCode).toBe(415);

        expect(response.body).toEqual({
            message: "Content-Type must be application/json"
        });
    });

    test("should return 404 for an unknown route", async () => {
        const response = await request(app)
            .get("/api/unknown-route");

        expect(response.statusCode).toBe(404);

        expect(response.body).toEqual({
            message: "Route not found"
        });
    });

});
