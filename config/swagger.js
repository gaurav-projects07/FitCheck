
const swaggerJsdoc = require("swagger-jsdoc");

const options = {
    definition: {
        openapi: "3.0.0",

        info: {
            title: "FitCheck API",
            version: "1.0.0",
            description:
                "API documentation for FitCheck - a student-focused internship discovery and eligibility platform."
        },

        servers: [
            {
                url: "http://localhost:3000",
                description: "Local development server"
            }
        ],

        tags: [
            {
                name: "Internships",
                description: "Internship CRUD operations"
            },
            {
                name: "Search",
                description: "Internship search and filtering"
            }
        ],

        components: {
            schemas: {
                Internship: {
                    type: "object",
                    properties: {
                        id: {
                            type: "integer",
                            example: 1
                        },
                        company: {
                            type: "string",
                            example: "Google"
                        },
                        role: {
                            type: "string",
                            example: "Software Engineering Intern"
                        },
                        location: {
                            type: "string",
                            example: "Bangalore"
                        },
                        description: {
                            type: "string",
                            nullable: true,
                            example: "Work on software engineering projects."
                        },
                        work_mode: {
                            type: "string",
                            nullable: true,
                            enum: ["Remote", "Hybrid", "On-site"],
                            example: "Hybrid"
                        },
                        stipend_amount: {
                            type: "number",
                            format: "double",
                            nullable: true,
                            example: 50000
                        },
                        stipend_currency: {
                            type: "string",
                            nullable: true,
                            example: "INR"
                        },
                        application_url: {
                            type: "string",
                            nullable: true,
                            example: "https://careers.google.com/"
                        },
                        source_url: {
                            type: "string",
                            nullable: true,
                            example: "https://example.com/internship"
                        },
                        application_deadline: {
                            type: "string",
                            format: "date",
                            nullable: true,
                            example: "2027-01-31"
                        },
                        created_at: {
                            type: "string",
                            format: "date-time",
                            example: "2026-12-09T10:30:00.000Z"
                        }
                    }
                },

                InternshipInput: {
                    type: "object",
                    required: ["company", "role", "location"],
                    properties: {
                        company: {
                            type: "string",
                            example: "Google"
                        },
                        role: {
                            type: "string",
                            example: "Software Engineering Intern"
                        },
                        location: {
                            type: "string",
                            example: "Bangalore"
                        },
                        description: {
                            type: "string",
                            nullable: true,
                            example: "Work on software engineering projects."
                        },
                        work_mode: {
                            type: "string",
                            nullable: true,
                            enum: ["Remote", "Hybrid", "On-site"],
                            example: "Hybrid"
                        },
                        stipend_amount: {
                            type: "number",
                            format: "double",
                            nullable: true,
                            example: 50000
                        },
                        stipend_currency: {
                            type: "string",
                            nullable: true,
                            pattern: "^[A-Z]{3}$",
                            example: "INR"
                        },
                        application_url: {
                            type: "string",
                            nullable: true,
                            example: "https://careers.google.com/"
                        },
                        source_url: {
                            type: "string",
                            nullable: true,
                            example: "https://example.com/internship"
                        },
                        application_deadline: {
                            type: "string",
                            format: "date",
                            nullable: true,
                            example: "2027-01-31"
                        }
                    }
                },

                InternshipUpdate: {
                    type: "object",
                    minProperties: 1,
                    properties: {
                        company: {
                            type: "string",
                            example: "Microsoft"
                        },
                        role: {
                            type: "string",
                            example: "Frontend Developer Intern"
                        },
                        location: {
                            type: "string",
                            example: "Hyderabad"
                        },
                        description: {
                            type: "string",
                            nullable: true
                        },
                        work_mode: {
                            type: "string",
                            nullable: true,
                            enum: ["Remote", "Hybrid", "On-site"]
                        },
                        stipend_amount: {
                            type: "number",
                            format: "double",
                            nullable: true
                        },
                        stipend_currency: {
                            type: "string",
                            nullable: true,
                            pattern: "^[A-Z]{3}$"
                        },
                        application_url: {
                            type: "string",
                            nullable: true
                        },
                        source_url: {
                            type: "string",
                            nullable: true
                        },
                        application_deadline: {
                            type: "string",
                            format: "date",
                            nullable: true
                        }
                    }
                },

                InternshipListResponse: {
                    type: "object",
                    properties: {
                        internships: {
                            type: "array",
                            items: {
                                $ref: "#/components/schemas/Internship"
                            }
                        },
                        total: {
                            type: "integer",
                            example: 25
                        },
                        page: {
                            type: "integer",
                            example: 1
                        },
                        limit: {
                            type: "integer",
                            example: 10
                        },
                        totalPages: {
                            type: "integer",
                            example: 3
                        }
                    }
                },

                InternshipResponse: {
                    type: "object",
                    properties: {
                        message: {
                            type: "string",
                            example: "Internship created successfully!"
                        },
                        internship: {
                            $ref: "#/components/schemas/Internship"
                        }
                    }
                },

                ErrorResponse: {
                    type: "object",
                    properties: {
                        message: {
                            type: "string",
                            example: "Internship not found"
                        }
                    }
                }
            }
        }
    },

    apis: ["./routes/*.js"]
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
