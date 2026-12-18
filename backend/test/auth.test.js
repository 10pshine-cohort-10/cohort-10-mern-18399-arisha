const request = require("supertest");
const { expect } = require("chai");

const app = require("../app");
const pool = require("../config/db");

describe("Authentication API", function () {
    const password = "StrongPass123!";
    const createdEmails = [];

    const generateEmail = () =>
        `auth-test-${Date.now()}-${Math.random()
            .toString(36)
            .slice(2)}@example.com`;

    const registerUser = async () => {
        try {
            const email = generateEmail();
             createdEmails.push(email);

            const response = await request(app)
                .post("/api/auth/signup")
                .send({
                    name: "Mocha Test User",
                    email,
                    password,
                });

            expect(response.status).to.equal(201);

           

            return email;
        } catch (error) {
            throw error;
        }
    };

    const loginUser = async (email) => {
        try {
            const response = await request(app)
                .post("/api/auth/login")
                .send({
                    email,
                    password,
                });

            expect(response.status).to.equal(200);
            expect(response.body.token).to.be.a("string");

            return response.body.token;
        } catch (error) {
            throw error;
        }
    };

    after(async function () {
        try {
            if (createdEmails.length > 0) {
                await pool.query(
                    "DELETE FROM users WHERE email = ANY($1::varchar[])",
                    [createdEmails]
                );
            }
        } catch (error) {
            throw error;
        }
    });

    it("should register a new user", async function () {
        try {
            const email = generateEmail();
            createdEmails.push(email);

            const response = await request(app)
                .post("/api/auth/signup")
                .send({
                    name: "Mocha Test User",
                    email,
                    password,
                });

            expect(response.status).to.equal(201);
            expect(response.body.success).to.equal(true);
            expect(response.body.user.email).to.equal(email);

            
        } catch (error) {
            throw error;
        }
    });

    it("should reject duplicate email registration", async function () {
        try {
            const email = await registerUser();

            const response = await request(app)
                .post("/api/auth/signup")
                .send({
                    name: "Another User",
                    email,
                    password,
                });

            expect(response.status).to.equal(409);
        } catch (error) {
            throw error;
        }
    });

    it("should reject an invalid email", async function () {
        try {
            const response = await request(app)
                .post("/api/auth/signup")
                .send({
                    name: "Invalid User",
                    email: "invalid-email",
                    password,
                });

            expect(response.status).to.equal(400);
        } catch (error) {
            throw error;
        }
    });

    it("should login with valid credentials", async function () {
        try {
            const email = await registerUser();

            const response = await request(app)
                .post("/api/auth/login")
                .send({
                    email,
                    password,
                });

            expect(response.status).to.equal(200);
            expect(response.body.success).to.equal(true);
            expect(response.body.token).to.be.a("string");
        } catch (error) {
            throw error;
        }
    });

    it("should reject incorrect login credentials", async function () {
        try {
            const email = await registerUser();

            const response = await request(app)
                .post("/api/auth/login")
                .send({
                    email,
                    password: "WrongPassword123!",
                });

            expect(response.status).to.equal(401);
        } catch (error) {
            throw error;
        }
    });

    it("should reject profile access without a token", async function () {
        try {
            const response = await request(app)
                .get("/api/auth/profile");

            expect(response.status).to.equal(401);
        } catch (error) {
            throw error;
        }
    });

    it("should allow profile access with a valid token", async function () {
        try {
            const email = await registerUser();
            const token = await loginUser(email);

            const response = await request(app)
                .get("/api/auth/profile")
                .set("Authorization", `Bearer ${token}`);

            expect(response.status).to.equal(200);
            expect(response.body.success).to.equal(true);
        } catch (error) {
            throw error;
        }
    });
});
