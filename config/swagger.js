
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
            },
            {
                name: "Authentication",
                description: "User registration, login and account management"
            },
            {
                name: "Student Profiles",
                description: "Manage authenticated students' academic profiles and preferences"
            },
            {
                name: "Eligibility",
                description: "Evaluate student eligibility against internship requirements"
            }
        ],

        components: {
            securitySchemes: {
                bearerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                    description: "Enter your JWT token obtained after registration or login."
                }
            },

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
                        minimum_cgpa: {
                            type: "number",
                            nullable: true,
                            example: 8.0
                        },
                        cgpa_scale: {
                            type: "number",
                            nullable: true,
                            enum: [4, 10],
                            example: 10
                        },
                        eligible_degrees: {
                            type: "array",
                            nullable: true,
                            items: {
                                type: "string"
                            },
                            example: ["B.Tech", "B.E."]
                        },
                        eligible_branches: {
                            type: "array",
                            nullable: true,
                            items: {
                                type: "string"
                            },
                            example: [
                                "Computer Science and Engineering",
                                "Information Technology"
                            ]
                        },
                        required_skills: {
                            type: "array",
                            nullable: true,
                            items: {
                                type: "string"
                            },
                            example: ["C++", "JavaScript", "React"]
                        },
                        preferred_skills: {
                            type: "array",
                            nullable: true,
                            items: {
                                type: "string"
                            },
                            example: ["Node.js", "MySQL"]
                        },
                        eligible_graduation_years: {
                            type: "array",
                            nullable: true,
                            items: {
                                type: "integer"
                            },
                            example: [2028, 2029]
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
                        },
                        minimum_cgpa: {
                            type: "number",
                            minimum: 0,
                            nullable: true,
                            example: 8.0
                        },
                        cgpa_scale: {
                            type: "number",
                            nullable: true,
                            enum: [4, 10],
                            example: 10
                        },
                        eligible_degrees: {
                            type: "array",
                            nullable: true,
                            items: {
                                type: "string"
                            },
                            example: ["B.Tech", "B.E."]
                        },
                        eligible_branches: {
                            type: "array",
                            nullable: true,
                            items: {
                                type: "string"
                            },
                            example: ["Computer Science and Engineering"]
                        },
                        required_skills: {
                            type: "array",
                            nullable: true,
                            items: {
                                type: "string"
                            },
                            example: ["C++", "JavaScript"]
                        },
                        preferred_skills: {
                            type: "array",
                            nullable: true,
                            items: {
                                type: "string"
                            },
                            example: ["React", "Node.js"]
                        },
                        eligible_graduation_years: {
                            type: "array",
                            nullable: true,
                            items: {
                                type: "integer"
                            },
                            example: [2028, 2029]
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
                        },
                        minimum_cgpa: {
                            type: "number",
                            minimum: 0,
                            nullable: true
                        },
                        cgpa_scale: {
                            type: "number",
                            nullable: true,
                            enum: [4, 10]
                        },
                        eligible_degrees: {
                            type: "array",
                            nullable: true,
                            items: {
                                type: "string"
                            }
                        },
                        eligible_branches: {
                            type: "array",
                            nullable: true,
                            items: {
                                type: "string"
                            }
                        },
                        required_skills: {
                            type: "array",
                            nullable: true,
                            items: {
                                type: "string"
                            }
                        },
                        preferred_skills: {
                            type: "array",
                            nullable: true,
                            items: {
                                type: "string"
                            }
                        },
                        eligible_graduation_years: {
                            type: "array",
                            nullable: true,
                            items: {
                                type: "integer"
                            }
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

                StudentProfile: {
                    type: "object",
                    properties: {
                        id: {
                            type: "integer",
                            example: 1
                        },
                        user_id: {
                            type: "integer",
                            example: 1
                        },
                        university: {
                            type: "string",
                            nullable: true,
                            example: "VIT-AP University"
                        },
                        degree: {
                            type: "string",
                            nullable: true,
                            example: "B.Tech"
                        },
                        branch: {
                            type: "string",
                            nullable: true,
                            example: "Computer Science and Engineering"
                        },
                        graduation_year: {
                            type: "integer",
                            nullable: true,
                            example: 2029
                        },
                        cgpa: {
                            type: "number",
                            nullable: true,
                            example: 9.74
                        },
                        cgpa_scale: {
                            type: "number",
                            nullable: true,
                            enum: [4, 10],
                            example: 10
                        },
                        skills: {
                            type: "array",
                            items: {
                                type: "string"
                            },
                            example: ["C++", "JavaScript", "React", "Node.js", "MySQL"]
                        },
                        skills_confirmed: {
                            type: "boolean",
                            example: true
                        },
                        preferred_locations: {
                            type: "array",
                            items: {
                                type: "string"
                            },
                            example: ["Bangalore", "Hyderabad", "Delhi NCR"]
                        },
                        preferred_work_modes: {
                            type: "array",
                            items: {
                                type: "string",
                                enum: ["Remote", "Hybrid", "On-site"]
                            },
                            example: ["Remote", "Hybrid"]
                        },
                        preferred_roles: {
                            type: "array",
                            items: {
                                type: "string"
                            },
                            example: ["Software Engineering Intern", "Backend Developer Intern"]
                        }
                    }
                },

                StudentProfileInput: {
                    type: "object",
                    properties: {
                        university: {
                            type: "string",
                            maxLength: 150,
                            example: "VIT-AP University"
                        },
                        degree: {
                            type: "string",
                            maxLength: 100,
                            example: "B.Tech"
                        },
                        branch: {
                            type: "string",
                            maxLength: 150,
                            example: "Computer Science and Engineering"
                        },
                        graduation_year: {
                            type: "integer",
                            minimum: 2000,
                            maximum: 2100,
                            example: 2029
                        },
                        cgpa: {
                            type: "number",
                            minimum: 0,
                            example: 9.74
                        },
                        cgpa_scale: {
                            type: "number",
                            enum: [4, 10],
                            example: 10
                        },
                        skills: {
                            type: "array",
                            items: {
                                type: "string"
                            },
                            example: ["C++", "JavaScript", "React", "Node.js", "MySQL"]
                        },
                        skills_confirmed: {
                            type: "boolean",
                            example: true
                        },
                        preferred_locations: {
                            type: "array",
                            items: {
                                type: "string"
                            },
                            example: ["Bangalore", "Hyderabad", "Delhi NCR"]
                        },
                        preferred_work_modes: {
                            type: "array",
                            items: {
                                type: "string",
                                enum: ["Remote", "Hybrid", "On-site"]
                            },
                            example: ["Remote", "Hybrid"]
                        },
                        preferred_roles: {
                            type: "array",
                            items: {
                                type: "string"
                            },
                            example: ["Software Engineering Intern", "Backend Developer Intern"]
                        }
                    }
                },

                StudentProfileUpdate: {
                    allOf: [
                        {
                            $ref: "#/components/schemas/StudentProfileInput"
                        },
                        {
                            type: "object",
                            minProperties: 1
                        }
                    ]
                },

                SkillEligibility: {
                    type: "object",
                    properties: {
                        matched: {
                            type: "array",
                            items: {
                                type: "string"
                            },
                            example: ["C++", "JavaScript"]
                        },
                        missing: {
                            type: "array",
                            items: {
                                type: "string"
                            },
                            example: ["Python"]
                        },
                        uncertain: {
                            type: "array",
                            items: {
                                type: "string"
                            },
                            example: []
                        }
                    }
                },

                PreferredSkillEligibility: {
                    type: "object",
                    properties: {
                        matched: {
                            type: "array",
                            items: {
                                type: "string"
                            },
                            example: ["React"]
                        },
                        total: {
                            type: "integer",
                            example: 2
                        }
                    }
                },

                EligibilityResult: {
                    type: "object",
                    properties: {
                        internshipId: {
                            type: "integer",
                            example: 1
                        },
                        studentId: {
                            type: "integer",
                            example: 1
                        },
                        status: {
                            type: "string",
                            enum: ["Matched", "Not Matched", "Uncertain"],
                            example: "Matched"
                        },
                        reasons: {
                            type: "array",
                            items: {
                                type: "string"
                            },
                            example: ["CGPA requirement satisfied."]
                        },
                        uncertainReasons: {
                            type: "array",
                            items: {
                                type: "string"
                            },
                            example: []
                        },
                        skills: {
                            type: "object",
                            properties: {
                                required: {
                                    $ref: "#/components/schemas/SkillEligibility"
                                },
                                preferred: {
                                    $ref: "#/components/schemas/PreferredSkillEligibility"
                                }
                            }
                        }
                    }
                },

                EligibilityResponse: {
                    type: "object",
                    properties: {
                        message: {
                            type: "string",
                            example: "Eligibility calculated successfully"
                        },
                        eligibility: {
                            $ref: "#/components/schemas/EligibilityResult"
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
