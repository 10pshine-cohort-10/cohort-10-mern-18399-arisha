const { Pool } = require("pg");
const { assertSeparateDatabases } = require("./databaseTarget");

const isTest = process.env.NODE_ENV === "test";

const databaseUrl = isTest
    ? process.env.TEST_DATABASE_URL
    : process.env.DATABASE_URL;

if (!databaseUrl) {
    throw new Error(
        isTest
            ? "TEST_DATABASE_URL is required for testing."
            : "DATABASE_URL is required."
    );
}

if (isTest) {
    assertSeparateDatabases(
        databaseUrl,
        process.env.DATABASE_URL
    );
}

const pool = new Pool({
    connectionString: databaseUrl,
    options: [
        process.env.PGOPTIONS,
        "-c timezone=UTC",
    ].filter(Boolean).join(" "),
});

pool.on("error", (error) => {
    console.error("Unexpected database pool error:", error.message);
});

module.exports = pool;
