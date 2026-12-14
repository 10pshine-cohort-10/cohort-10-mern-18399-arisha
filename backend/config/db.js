const { Pool } = require("pg");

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
    const developmentUrl = process.env.DATABASE_URL;

    if (!developmentUrl || databaseUrl === developmentUrl) {
        throw new Error("Test database must be separate from development database.");
    }

    const testHost = new URL(databaseUrl).hostname;
    const developmentHost = new URL(developmentUrl).hostname;

    if (testHost === developmentHost) {
        throw new Error("Test and development database endpoints must be different.");
    }
}

const pool = new Pool({
    connectionString: databaseUrl,
});

pool.on("error", (error) => {
    console.error("Unexpected database pool error:", error.message);
});

module.exports = pool;
