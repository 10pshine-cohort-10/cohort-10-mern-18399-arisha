const path = require("path");
const dotenv = require("dotenv");
const { assertSeparateDatabases } = require("../config/databaseTarget");

dotenv.config({
    path: path.resolve(__dirname, "../.env"),
});

process.env.NODE_ENV = "test";

const testUrl = process.env.TEST_DATABASE_URL;
const developmentUrl = process.env.DATABASE_URL;

assertSeparateDatabases(testUrl, developmentUrl);

const pool = require("../config/db");
const initializeDatabase = require("../config/initDb");

exports.mochaHooks = {
    async beforeAll() {
        console.log("TEST SETUP: Initializing test database...");
        await initializeDatabase();
        console.log("TEST SETUP: Database initialized.");
    },

    async afterAll() {
        console.log("TEST SETUP: Closing database pool...");
        await pool.end();
        console.log("TEST SETUP: Database pool closed.");
    },
};
