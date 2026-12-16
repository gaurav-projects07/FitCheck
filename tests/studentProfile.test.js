
const request = require("supertest");
const crypto = require("crypto");

const app = require("../app");

const createEmail = () => {
    return `profile-${crypto.randomUUID()}@example.com`;
};

const createUser = async () => {
    const userData = {
        name: "Profile Test Student",
        email: createEmail(),
        password: "SecurePass123"
    };

    const response = await request(app)
        .post("/api/auth/register")
        .send(userData);

    return {
        user: response.body.user,
        token: response.body.token
    };
};

describe("Student Profile API", () => {
    describe("POST /api/profile", () => {
        test("should create a student profile", async () => {
            const { user, token } = await createUser();

            const profileData = {
                university: "VIT-AP",
                degree: "B.Tech",
                branch: "Computer Science",
                graduation_year: 2029,
                cgpa: 9.5,
                cgpa_scale: 10,
                skills: ["C++", "JavaScript", "React"],
                preferred_locations: ["Delhi", "Bangalore"],
                preferred_work_modes: ["Remote", "Hybrid"],
                preferred_roles: ["Software Engineer Intern"]
            };

            const response = await request(app)
                .post("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send(profileData);

            expect(response.status).toBe(201);
            expect(response.body.message).toBe(
                "Student profile created successfully"
            );

            expect(response.body.profile).toMatchObject({
                user_id: user.id,
                university: profileData.university,
                degree: profileData.degree,
                branch: profileData.branch,
                graduation_year: profileData.graduation_year,
                cgpa: "9.50",
                cgpa_scale: "10.0"
            });

            expect(response.body.profile.skills).toEqual(
                profileData.skills
            );
            expect(response.body.profile.preferred_locations).toEqual(
                profileData.preferred_locations
            );
        });

        test("should create a profile with optional fields omitted", async () => {
            const { token } = await createUser();

            const response = await request(app)
                .post("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({});

            expect(response.status).toBe(201);
            expect(response.body.profile).toBeDefined();
        });

        test("should reject profile creation without authentication", async () => {
            const response = await request(app)
                .post("/api/profile")
                .send({
                    university: "VIT-AP"
                });

            expect(response.status).toBe(401);
        });

        test("should reject duplicate profile creation", async () => {
            const { token } = await createUser();

            await request(app)
                .post("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    university: "VIT-AP"
                });

            const response = await request(app)
                .post("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    university: "Another University"
                });

            expect(response.status).toBe(409);
        });

        test("should reject an invalid CGPA", async () => {
            const { token } = await createUser();

            const response = await request(app)
                .post("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    cgpa: 11,
                    cgpa_scale: 10
                });

            expect(response.status).toBe(400);
        });

        test("should reject an invalid CGPA scale", async () => {
            const { token } = await createUser();

            const response = await request(app)
                .post("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    cgpa: 3.5,
                    cgpa_scale: 5
                });

            expect(response.status).toBe(400);
        });

        test("should reject an invalid graduation year", async () => {
            const { token } = await createUser();

            const response = await request(app)
                .post("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    graduation_year: 1990
                });

            expect(response.status).toBe(400);
        });

        test("should reject an invalid work mode", async () => {
            const { token } = await createUser();

            const response = await request(app)
                .post("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    preferred_work_modes: ["Remote", "Flexible"]
                });

            expect(response.status).toBe(400);
        });

        test("should reject unexpected profile fields", async () => {
            const { token } = await createUser();

            const response = await request(app)
                .post("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    university: "VIT-AP",
                    user_id: 999
                });

            expect(response.status).toBe(400);
        });

        test("should reject a null CGPA scale", async () => {
            const { token } = await createUser();

            const response = await request(app)
                .post("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    cgpa_scale: null
                });

            expect(response.status).toBe(400);
        });

        test("should reject a non-boolean skills_confirmed value", async () => {
            const { token } = await createUser();

            const response = await request(app)
                .post("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    skills_confirmed: "true"
                });

            expect(response.status).toBe(400);
        });
    });

    describe("GET /api/profile", () => {
        test("should retrieve the authenticated user's profile", async () => {
            const { token } = await createUser();

            await request(app)
                .post("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    university: "VIT-AP",
                    degree: "B.Tech"
                });

            const response = await request(app)
                .get("/api/profile")
                .set("Authorization", `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body.profile.university).toBe("VIT-AP");
            expect(response.body.profile.degree).toBe("B.Tech");
        });

        test("should return 404 when the profile does not exist", async () => {
            const { token } = await createUser();

            const response = await request(app)
                .get("/api/profile")
                .set("Authorization", `Bearer ${token}`);

            expect(response.status).toBe(404);
        });

        test("should reject requests without authentication", async () => {
            const response = await request(app)
                .get("/api/profile");

            expect(response.status).toBe(401);
        });
    });

    describe("PATCH /api/profile", () => {
        test("should update existing profile fields", async () => {
            const { token } = await createUser();

            await request(app)
                .post("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    university: "Old University",
                    cgpa: 8.5
                });

            const response = await request(app)
                .patch("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    university: "VIT-AP",
                    cgpa: 9.5,
                    skills: ["C++", "React"]
                });

            expect(response.status).toBe(200);
            expect(response.body.profile.university).toBe("VIT-AP");
            expect(response.body.profile.cgpa).toBe("9.50");
            expect(response.body.profile.skills).toEqual([
                "C++",
                "React"
            ]);
        });

        test("should preserve fields that were not updated", async () => {
            const { token } = await createUser();

            await request(app)
                .post("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    university: "VIT-AP",
                    degree: "B.Tech"
                });

            const response = await request(app)
                .patch("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    branch: "Computer Science"
                });

            expect(response.status).toBe(200);
            expect(response.body.profile.university).toBe("VIT-AP");
            expect(response.body.profile.degree).toBe("B.Tech");
            expect(response.body.profile.branch).toBe("Computer Science");
        });

        test("should reject an empty update request", async () => {
            const { token } = await createUser();

            await request(app)
                .post("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({});

            const response = await request(app)
                .patch("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({});

            expect(response.status).toBe(400);
        });

        test("should reject updates when a profile does not exist", async () => {
            const { token } = await createUser();

            const response = await request(app)
                .patch("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    university: "VIT-AP"
                });

            expect(response.status).toBe(404);
        });

        test("should reject unauthenticated updates", async () => {
            const response = await request(app)
                .patch("/api/profile")
                .send({
                    university: "VIT-AP"
                });

            expect(response.status).toBe(401);
        });

        test("should reject an invalid skills field", async () => {
            const { token } = await createUser();

            await request(app)
                .post("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({});

            const response = await request(app)
                .patch("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    skills: "C++"
                });

            expect(response.status).toBe(400);
        });

        test("should reject CGPA exceeding the existing 4-point scale", async () => {
            const { token } = await createUser();

            await request(app)
                .post("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    cgpa: 3.5,
                    cgpa_scale: 4
                });

            const response = await request(app)
                .patch("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    cgpa: 8
                });

            expect(response.status).toBe(400);
        });

        test("should reject changing the scale below the existing CGPA", async () => {
            const { token } = await createUser();

            await request(app)
                .post("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    cgpa: 9,
                    cgpa_scale: 10
                });

            const response = await request(app)
                .patch("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    cgpa_scale: 4
                });

            expect(response.status).toBe(400);
        });

        test("should accept CGPA within the existing 4-point scale", async () => {
            const { token } = await createUser();

            await request(app)
                .post("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    cgpa: 3,
                    cgpa_scale: 4
                });

            const response = await request(app)
                .patch("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    cgpa: 3.5
                });

            expect(response.status).toBe(200);
            expect(response.body.profile.cgpa).toBe("3.50");
            expect(response.body.profile.cgpa_scale).toBe("4.0");
        });

        test("should reject setting the CGPA scale to null", async () => {
            const { token } = await createUser();

            await request(app)
                .post("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    cgpa: 8,
                    cgpa_scale: 10
                });

            const response = await request(app)
                .patch("/api/profile")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    cgpa_scale: null
                });

            expect(response.status).toBe(400);
        });
    });

    describe("Profile ownership", () => {
        test("should keep profiles isolated between different users", async () => {
            const firstUser = await createUser();
            const secondUser = await createUser();

            await request(app)
                .post("/api/profile")
                .set("Authorization", `Bearer ${firstUser.token}`)
                .send({
                    university: "First University"
                });

            const response = await request(app)
                .get("/api/profile")
                .set("Authorization", `Bearer ${secondUser.token}`);

            expect(response.status).toBe(404);
        });
    });
});
