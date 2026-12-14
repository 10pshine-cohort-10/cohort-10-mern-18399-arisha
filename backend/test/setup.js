const path = require("path");
const dotenv = require("dotenv");

dotenv.config({
    path: path.resolve(__dirname, "../.env"),
});

process.env.NODE_ENV = "test";

const testUrl = process.env.TEST_DATABASE_URL;
const developmentUrl = process.env.DATABASE_URL;

if (!testUrl || !developmentUrl) {
    throw new Error("Both database URLs must be configured.");
}

if (testUrl === developmentUrl) {
    throw new Error("Test database must be separate from development database.");
}

if (new URL(testUrl).hostname === new URL(developmentUrl).hostname) {
    throw new Error("Test and development endpoints must be different.");
}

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
