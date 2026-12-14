const request = require("supertest");
const { expect } = require("chai");

const app = require("../app");
const pool = require("../config/db");

describe("Authentication API", function () {
    const email = `auth-test-${Date.now()}@example.com`;
    const password = "StrongPass123!";

    let token;

    after(async function () {
        await pool.query(
            "DELETE FROM users WHERE email = $1",
            [email]
        );
    });

    it("should register a new user", async function () {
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
    });

    it("should reject duplicate email registration", async function () {
        const response = await request(app)
            .post("/api/auth/signup")
            .send({
                name: "Another User",
                email,
                password,
            });

        expect(response.status).to.equal(409);
    });

    it("should reject an invalid email", async function () {
        const response = await request(app)
            .post("/api/auth/signup")
            .send({
                name: "Invalid User",
                email: "invalid-email",
                password,
            });

        expect(response.status).to.equal(400);
    });

    it("should login with valid credentials", async function () {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email,
                password,
            });

        expect(response.status).to.equal(200);
        expect(response.body.success).to.equal(true);
        expect(response.body.token).to.be.a("string");

        token = response.body.token;
    });

    it("should reject incorrect login credentials", async function () {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email,
                password: "WrongPassword123!",
            });

        expect(response.status).to.equal(401);
    });

    it("should reject profile access without a token", async function () {
        const response = await request(app)
            .get("/api/auth/profile");

        expect(response.status).to.equal(401);
    });

    it("should allow profile access with a valid token", async function () {
        const response = await request(app)
            .get("/api/auth/profile")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).to.equal(200);
        expect(response.body.success).to.equal(true);
    });
});
