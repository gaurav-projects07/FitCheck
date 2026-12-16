
const request = require("supertest");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const app = require("../app");
const testPool = require("../config/testDb");

const createEmail = () => {
    return `fitcheck-${crypto.randomUUID()}@example.com`;
};

describe("Authentication API", () => {
    describe("POST /api/auth/register", () => {
        test("should register a new user and securely hash the password", async () => {
            const userData = {
                name: "Test Student",
                email: createEmail(),
                password: "SecurePass123"
            };

            const response = await request(app)
                .post("/api/auth/register")
                .send(userData);

            expect(response.status).toBe(201);
            expect(response.body.message).toBe("Account created successfully");
            expect(response.body.user).toMatchObject({
                name: userData.name,
                email: userData.email
            });
            expect(response.body.token).toEqual(expect.any(String));
            expect(response.body.user.password_hash).toBeUndefined();
            expect(response.body.user.password).toBeUndefined();

            const [rows] = await testPool.execute(
                "SELECT password_hash FROM users WHERE email = ?",
                [userData.email]
            );

            expect(rows).toHaveLength(1);
            expect(rows[0].password_hash).not.toBe(userData.password);
            expect(
                await bcrypt.compare(
                    userData.password,
                    rows[0].password_hash
                )
            ).toBe(true);
        });

        test("should normalize email addresses to lowercase during registration", async () => {
            const email = `FitCheck-${crypto.randomUUID()}@Example.com`;

            const response = await request(app)
                .post("/api/auth/register")
                .send({
                    name: "Test Student",
                    email,
                    password: "SecurePass123"
                });

            expect(response.status).toBe(201);
            expect(response.body.user.email).toBe(email.toLowerCase());
        });

        test("should accept a Unicode password within the 72-byte limit", async () => {
            const password = "SecurePass123😊";

            const response = await request(app)
                .post("/api/auth/register")
                .send({
                    name: "Unicode Student",
                    email: createEmail(),
                    password
                });

            expect(response.status).toBe(201);
        });

        test("should reject passwords exceeding 72 UTF-8 bytes", async () => {
            const response = await request(app)
                .post("/api/auth/register")
                .send({
                    name: "Test Student",
                    email: createEmail(),
                    password: "😊".repeat(19)
                });

            expect(response.status).toBe(400);
        });

        test("should reject duplicate email addresses", async () => {
            const userData = {
                name: "Test Student",
                email: createEmail(),
                password: "SecurePass123"
            };

            await request(app)
                .post("/api/auth/register")
                .send(userData);

            const response = await request(app)
                .post("/api/auth/register")
                .send(userData);

            expect(response.status).toBe(409);
            expect(response.body.message).toBe(
                "An account with this email already exists"
            );
        });

        test("should reject an invalid name", async () => {
            const response = await request(app)
                .post("/api/auth/register")
                .send({
                    name: " ",
                    email: createEmail(),
                    password: "SecurePass123"
                });

            expect(response.status).toBe(400);
        });

        test("should reject an invalid email", async () => {
            const response = await request(app)
                .post("/api/auth/register")
                .send({
                    name: "Test Student",
                    email: "invalid-email",
                    password: "SecurePass123"
                });

            expect(response.status).toBe(400);
        });

        test("should reject passwords shorter than 8 characters", async () => {
            const response = await request(app)
                .post("/api/auth/register")
                .send({
                    name: "Test Student",
                    email: createEmail(),
                    password: "short"
                });

            expect(response.status).toBe(400);
        });

        test("should reject missing registration fields", async () => {
            const response = await request(app)
                .post("/api/auth/register")
                .send({
                    name: "Test Student",
                    email: createEmail()
                });

            expect(response.status).toBe(400);
        });

        test("should reject unexpected request fields", async () => {
            const response = await request(app)
                .post("/api/auth/register")
                .send({
                    name: "Test Student",
                    email: createEmail(),
                    password: "SecurePass123",
                    role: "admin"
                });

            expect(response.status).toBe(400);
        });
    });

    describe("POST /api/auth/login", () => {
        test("should log in an existing user", async () => {
            const userData = {
                name: "Login Student",
                email: createEmail(),
                password: "SecurePass123"
            };

            await request(app)
                .post("/api/auth/register")
                .send(userData);

            const response = await request(app)
                .post("/api/auth/login")
                .send({
                    email: userData.email,
                    password: userData.password
                });

            expect(response.status).toBe(200);
            expect(response.body.message).toBe("Login successful");
            expect(response.body.user).toMatchObject({
                name: userData.name,
                email: userData.email
            });
            expect(response.body.token).toEqual(expect.any(String));
            expect(response.body.user.password_hash).toBeUndefined();
        });

        test("should log in using an uppercase email address", async () => {
            const email = createEmail();

            await request(app)
                .post("/api/auth/register")
                .send({
                    name: "Login Student",
                    email,
                    password: "SecurePass123"
                });

            const response = await request(app)
                .post("/api/auth/login")
                .send({
                    email: email.toUpperCase(),
                    password: "SecurePass123"
                });

            expect(response.status).toBe(200);
            expect(response.body.user.email).toBe(email.toLowerCase());
        });

        test("should reject passwords exceeding 72 UTF-8 bytes", async () => {
            const response = await request(app)
                .post("/api/auth/login")
                .send({
                    email: createEmail(),
                    password: "😊".repeat(19)
                });

            expect(response.status).toBe(400);
        });

        test("should reject missing login fields", async () => {
            const response = await request(app)
                .post("/api/auth/login")
                .send({
                    email: createEmail()
                });

            expect(response.status).toBe(400);
        });

        test("should reject an incorrect password", async () => {
            const userData = {
                name: "Login Student",
                email: createEmail(),
                password: "SecurePass123"
            };

            await request(app)
                .post("/api/auth/register")
                .send(userData);

            const response = await request(app)
                .post("/api/auth/login")
                .send({
                    email: userData.email,
                    password: "WrongPassword123"
                });

            expect(response.status).toBe(401);
        });

        test("should reject an unknown email address", async () => {
            const response = await request(app)
                .post("/api/auth/login")
                .send({
                    email: createEmail(),
                    password: "SecurePass123"
                });

            expect(response.status).toBe(401);
        });

        test("should reject unexpected request fields", async () => {
            const response = await request(app)
                .post("/api/auth/login")
                .send({
                    email: createEmail(),
                    password: "SecurePass123",
                    role: "admin"
                });

            expect(response.status).toBe(400);
        });
    });

    describe("GET /api/auth/me", () => {
        test("should reject requests without an authentication token", async () => {
            const response = await request(app)
                .get("/api/auth/me");

            expect(response.status).toBe(401);
        });

        test("should return the authenticated user's account", async () => {
            const userData = {
                name: "Profile Student",
                email: createEmail(),
                password: "SecurePass123"
            };

            const registerResponse = await request(app)
                .post("/api/auth/register")
                .send(userData);

            const token = registerResponse.body.token;

            const response = await request(app)
                .get("/api/auth/me")
                .set("Authorization", `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body.user).toMatchObject({
                id: registerResponse.body.user.id,
                name: userData.name,
                email: userData.email
            });
            expect(response.body.user.password_hash).toBeUndefined();
        });

        test("should reject an invalid authentication token", async () => {
            const response = await request(app)
                .get("/api/auth/me")
                .set("Authorization", "Bearer invalid-token");

            expect(response.status).toBe(401);
        });

        test("should reject a token containing an invalid user ID", async () => {
            const token = jwt.sign(
                {
                    id: -1,
                    email: "test@example.com"
                },
                process.env.JWT_SECRET,
                {
                    algorithm: "HS256",
                    expiresIn: "1h"
                }
            );

            const response = await request(app)
                .get("/api/auth/me")
                .set("Authorization", `Bearer ${token}`);

            expect(response.status).toBe(401);
        });

        test("should reject a token signed with an unsupported algorithm", async () => {
            const token = jwt.sign(
                {
                    id: 1,
                    email: "test@example.com"
                },
                process.env.JWT_SECRET,
                {
                    algorithm: "HS384",
                    expiresIn: "1h"
                }
            );

            const response = await request(app)
                .get("/api/auth/me")
                .set("Authorization", `Bearer ${token}`);

            expect(response.status).toBe(401);
        });
    });
});
