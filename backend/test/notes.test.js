const request = require("supertest");
const { expect } = require("chai");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = require("../app");
const pool = require("../config/db");

describe("Notes API", function () {
    const firstEmail = `notes-test-${Date.now()}@example.com`;
    const secondEmail = `other-user-${Date.now()}@example.com`;

    const password = "StrongPass123!";

    let firstToken;
    let secondToken;
    let noteId;

    before(async function () {
        // Create the first user through the signup API.
        await request(app)
            .post("/api/auth/signup")
            .send({
                name: "Notes Test User",
                email: firstEmail,
                password,
            });

        const loginResponse = await request(app)
            .post("/api/auth/login")
            .send({
                email: firstEmail,
                password,
            });

        expect(loginResponse.status).to.equal(200);
        firstToken = loginResponse.body.token;

        // Create a second user for ownership testing.
        const hashedPassword = await bcrypt.hash(password, 10);

        const result = await pool.query(
            `INSERT INTO users (name, email, password)
             VALUES ($1, $2, $3)
             RETURNING id`,
            ["Another Test User", secondEmail, hashedPassword]
        );

        const secondUserId = result.rows[0].id;

        secondToken = jwt.sign(
            { id: secondUserId },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );
    });

    after(async function () {
        await pool.query(
            "DELETE FROM users WHERE email = ANY($1::text[])",
            [[firstEmail, secondEmail]]
        );
    });

    it("should create a note", async function () {
        const response = await request(app)
            .post("/api/notes")
            .set("Authorization", `Bearer ${firstToken}`)
            .send({
                title: "Testing Notes",
                content: "Created using Mocha and Supertest",
            });

        expect(response.status).to.equal(201);
        expect(response.body.success).to.equal(true);
        expect(response.body.note.title).to.equal("Testing Notes");

        noteId = response.body.note.id;
    });

    it("should retrieve all notes belonging to the user", async function () {
        const response = await request(app)
            .get("/api/notes")
            .set("Authorization", `Bearer ${firstToken}`);

        expect(response.status).to.equal(200);
        expect(response.body.success).to.equal(true);
        expect(response.body.notes).to.be.an("array");
    });

    it("should retrieve a single note", async function () {
        const response = await request(app)
            .get(`/api/notes/${noteId}`)
            .set("Authorization", `Bearer ${firstToken}`);

        expect(response.status).to.equal(200);
        expect(response.body.note.id).to.equal(noteId);
    });

    it("should update a note", async function () {
        const response = await request(app)
            .put(`/api/notes/${noteId}`)
            .set("Authorization", `Bearer ${firstToken}`)
            .send({
                title: "Updated Testing Notes",
                content: "Updated content",
            });

        expect(response.status).to.equal(200);
        expect(response.body.note.title).to.equal("Updated Testing Notes");
    });

    it("should prevent another user from accessing the note", async function () {
        const response = await request(app)
            .get(`/api/notes/${noteId}`)
            .set("Authorization", `Bearer ${secondToken}`);

        expect(response.status).to.equal(404);
    });

    it("should reject an invalid note ID", async function () {
        const response = await request(app)
            .get("/api/notes/abc")
            .set("Authorization", `Bearer ${firstToken}`);

        expect(response.status).to.equal(400);
    });

    it("should reject a note without a title", async function () {
        const response = await request(app)
            .post("/api/notes")
            .set("Authorization", `Bearer ${firstToken}`)
            .send({
                content: "Missing title",
            });

        expect(response.status).to.equal(400);
    });

    it("should reject requests without authentication", async function () {
        const response = await request(app)
            .get("/api/notes");

        expect(response.status).to.equal(401);
    });

    it("should delete a note", async function () {
        const response = await request(app)
            .delete(`/api/notes/${noteId}`)
            .set("Authorization", `Bearer ${firstToken}`);

        expect(response.status).to.equal(200);
        expect(response.body.success).to.equal(true);
    });

    it("should return 404 for a deleted note", async function () {
        const response = await request(app)
            .get(`/api/notes/${noteId}`)
            .set("Authorization", `Bearer ${firstToken}`);

        expect(response.status).to.equal(404);
    });
});
