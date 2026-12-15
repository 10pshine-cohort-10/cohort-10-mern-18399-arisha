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
        const email = generateEmail();

        const response = await request(app)
            .post("/api/auth/signup")
            .send({
                name: "Mocha Test User",
                email,
                password,
            });

        expect(response.status).to.equal(201);

        createdEmails.push(email);

        return email;
    };

    const loginUser = async (email) => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email,
                password,
            });

        expect(response.status).to.equal(200);
        expect(response.body.token).to.be.a("string");

        return response.body.token;
    };

    after(async function () {
        if (createdEmails.length > 0) {
            await pool.query(
                "DELETE FROM users WHERE email = ANY($1::varchar[])",
                [createdEmails]
            );
        }
    });

    it("should register a new user", async function () {
        const email = generateEmail();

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

        createdEmails.push(email);
    });

    it("should reject duplicate email registration", async function () {
        const email = await registerUser();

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
    });

    it("should reject incorrect login credentials", async function () {
        const email = await registerUser();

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
        const email = await registerUser();
        const token = await loginUser(email);

        const response = await request(app)
            .get("/api/auth/profile")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).to.equal(200);
        expect(response.body.success).to.equal(true);
    });
});
