
const request = require("supertest");
const { expect } = require("chai");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = require("../app");
const pool = require("../config/db");

describe("Notes API", function () {
    const uniqueId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const firstEmail = `notes-test-${uniqueId}@example.com`;
    const secondEmail = `other-user-${uniqueId}@example.com`;
    const password = "StrongPass123!";

    let firstToken;
    let secondToken;
    let firstUserId;

    before(async function () {
    const hashedPassword = await bcrypt.hash(password, 10);

    const firstUser = await pool.query(
        `INSERT INTO users (name, email, password)
         VALUES ($1, $2, $3)
         RETURNING id`,
        ["Notes Test User", firstEmail, hashedPassword]
    );

    firstToken = jwt.sign(
        { id: firstUser.rows[0].id },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
    );

    const secondUser = await pool.query(
        `INSERT INTO users (name, email, password)
         VALUES ($1, $2, $3)
         RETURNING id`,
        ["Another Test User", secondEmail, hashedPassword]
    );

    secondToken = jwt.sign(
        { id: secondUser.rows[0].id },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
    );
});

    after(async function () {
        await pool.query(
            "DELETE FROM users WHERE email = ANY($1::varchar[])",
            [[firstEmail, secondEmail]]
        );
    });

    const createNote = async (title = "Testing Notes") => {
        const response = await request(app)
            .post("/api/notes")
            .set("Authorization", `Bearer ${firstToken}`)
            .send({
                title,
                content: "Created using Mocha and Supertest",
            });

        expect(response.status).to.equal(201);

        return response.body.note;
    };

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
    });

    it("should retrieve all notes belonging to the user", async function () {
        await createNote();

        const response = await request(app)
            .get("/api/notes")
            .set("Authorization", `Bearer ${firstToken}`);

        expect(response.status).to.equal(200);
        expect(response.body.success).to.equal(true);
        expect(response.body.notes).to.be.an("array");
    });

    it("should retrieve a single note", async function () {
        const note = await createNote();

        const response = await request(app)
            .get(`/api/notes/${note.id}`)
            .set("Authorization", `Bearer ${firstToken}`);

        expect(response.status).to.equal(200);
        expect(response.body.note.id).to.equal(note.id);
    });

    it("should update a note", async function () {
        const note = await createNote();

        const response = await request(app)
            .put(`/api/notes/${note.id}`)
            .set("Authorization", `Bearer ${firstToken}`)
            .send({
                title: "Updated Testing Notes",
                content: "Updated content",
            });

        expect(response.status).to.equal(200);
        expect(response.body.note.title).to.equal("Updated Testing Notes");
    });

    it("should prevent another user from accessing the note", async function () {
        const note = await createNote();

        const response = await request(app)
            .get(`/api/notes/${note.id}`)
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
        const note = await createNote();

        const response = await request(app)
            .delete(`/api/notes/${note.id}`)
            .set("Authorization", `Bearer ${firstToken}`);

        expect(response.status).to.equal(200);
        expect(response.body.success).to.equal(true);
    });

    it("should return 404 for a deleted note", async function () {
        const note = await createNote();

        const deleteResponse = await request(app)
            .delete(`/api/notes/${note.id}`)
            .set("Authorization", `Bearer ${firstToken}`);

        expect(deleteResponse.status).to.equal(200);

        const response = await request(app)
            .get(`/api/notes/${note.id}`)
            .set("Authorization", `Bearer ${firstToken}`);

        expect(response.status).to.equal(404);
    });
});
