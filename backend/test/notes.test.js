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

    before(async function () {
        try {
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
        } catch (error) {
            throw error;
        }
    });

    after(async function () {
        try {
            await pool.query(
                "DELETE FROM users WHERE email = ANY($1::varchar[])",
                [[firstEmail, secondEmail]]
            );
        } catch (error) {
            throw error;
        }
    });

    const createNote = async (title = "Testing Notes") => {
        try {
            const response = await request(app)
                .post("/api/notes")
                .set("Authorization", `Bearer ${firstToken}`)
                .send({
                    title,
                    content: "Created using Mocha and Supertest",
                });

            expect(response.status).to.equal(201);

            return response.body.note;
        } catch (error) {
            throw error;
        }
    };

    it("should create a note", async function () {
        try {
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
        } catch (error) {
            throw error;
        }
    });

    it("should retrieve all notes belonging to the user", async function () {
        try {
            await createNote();

            const response = await request(app)
                .get("/api/notes")
                .set("Authorization", `Bearer ${firstToken}`);

            expect(response.status).to.equal(200);
            expect(response.body.success).to.equal(true);
            expect(response.body.notes).to.be.an("array");
        } catch (error) {
            throw error;
        }
    });

    it("should retrieve a single note", async function () {
        try {
            const note = await createNote();

            const response = await request(app)
                .get(`/api/notes/${note.id}`)
                .set("Authorization", `Bearer ${firstToken}`);

            expect(response.status).to.equal(200);
            expect(response.body.note.id).to.equal(note.id);
        } catch (error) {
            throw error;
        }
    });

      it("should update a note", async function () {
        try {
            const note = await createNote();

            const response = await request(app)
                .put(`/api/notes/${note.id}`)
                .set("Authorization", `Bearer ${firstToken}`)
                .send({
                    title: "Updated Testing Notes",
                    content: "Updated content",
                    expectedUpdatedAt: note.updated_at,
                });

            expect(response.status).to.equal(200);
            expect(response.body.note.title).to.equal("Updated Testing Notes");
            expect(response.body.note.content).to.equal("Updated content");
        } catch (error) {
            throw error;
        }
    });

    it("should reject an update using an outdated timestamp", async function () {
        try {
            const note = await createNote();

            const firstUpdate = await request(app)
                .put(`/api/notes/${note.id}`)
                .set("Authorization", `Bearer ${firstToken}`)
                .send({
                    title: "First Update",
                    content: "Latest content",
                    expectedUpdatedAt: note.updated_at,
                });

            expect(firstUpdate.status).to.equal(200);

            const secondUpdate = await request(app)
                .put(`/api/notes/${note.id}`)
                .set("Authorization", `Bearer ${firstToken}`)
                .send({
                    title: "Outdated Update",
                    content: "This should not overwrite the latest content",
                    expectedUpdatedAt: note.updated_at,
                });

            expect(secondUpdate.status).to.equal(409);
            expect(secondUpdate.body.message).to.include(
                "updated elsewhere"
            );
        } catch (error) {
            throw error;
        }
    });
    it("should prevent another user from accessing the note", async function () {
        try {
            const note = await createNote();

            const response = await request(app)
                .get(`/api/notes/${note.id}`)
                .set("Authorization", `Bearer ${secondToken}`);

            expect(response.status).to.equal(404);
        } catch (error) {
            throw error;
        }
    });

    it("should reject an invalid note ID", async function () {
        try {
            const response = await request(app)
                .get("/api/notes/abc")
                .set("Authorization", `Bearer ${firstToken}`);

            expect(response.status).to.equal(400);
        } catch (error) {
            throw error;
        }
    });

    it("should reject a note without a title", async function () {
        try {
            const response = await request(app)
                .post("/api/notes")
                .set("Authorization", `Bearer ${firstToken}`)
                .send({
                    content: "Missing title",
                });

            expect(response.status).to.equal(400);
        } catch (error) {
            throw error;
        }
    });

    it("should reject requests without authentication", async function () {
        try {
            const response = await request(app)
                .get("/api/notes");

            expect(response.status).to.equal(401);
        } catch (error) {
            throw error;
        }
    });

    it("should delete a note", async function () {
        try {
            const note = await createNote();

            const response = await request(app)
                .delete(`/api/notes/${note.id}`)
                .set("Authorization", `Bearer ${firstToken}`);

            expect(response.status).to.equal(200);
            expect(response.body.success).to.equal(true);
        } catch (error) {
            throw error;
        }
    });

    it("should not recreate a deleted note when the same client request ID is reused", async function () {
        const clientRequestId = require("crypto").randomUUID();

        const createResponse = await request(app)
            .post("/api/notes")
            .set("Authorization", `Bearer ${firstToken}`)
            .send({
                title: "Idempotency Test",
                content: "Test content",
                clientRequestId,
            });

        expect(createResponse.status).to.equal(201);

        const noteId = createResponse.body.note.id;

        const deleteResponse = await request(app)
            .delete(`/api/notes/${noteId}`)
            .set("Authorization", `Bearer ${firstToken}`);

        expect(deleteResponse.status).to.equal(200);

        const retryResponse = await request(app)
            .post("/api/notes")
            .set("Authorization", `Bearer ${firstToken}`)
            .send({
                title: "Idempotency Test",
                content: "Test content",
                clientRequestId,
            });

        expect(retryResponse.status).to.equal(409);
    });

    it("should return 404 for a deleted note", async function () {
        try {
            const note = await createNote();

            const deleteResponse = await request(app)
                .delete(`/api/notes/${note.id}`)
                .set("Authorization", `Bearer ${firstToken}`);

            expect(deleteResponse.status).to.equal(200);

            const response = await request(app)
                .get(`/api/notes/${note.id}`)
                .set("Authorization", `Bearer ${firstToken}`);

            expect(response.status).to.equal(404);
        } catch (error) {
            throw error;
        }
    });