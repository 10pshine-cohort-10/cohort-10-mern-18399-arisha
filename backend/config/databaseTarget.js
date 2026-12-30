const { Client } = require("pg");

const normalizeHost = (host) => {
    const normalizedHost = String(host)
        .toLowerCase()
        .replace(/\.$/, "");

    if (
        normalizedHost === "localhost" ||
        normalizedHost === "127.0.0.1" ||
        normalizedHost === "::1"
    ) {
        return "loopback";
    }

    return normalizedHost;
};

const getDatabaseTarget = (connectionString) => {
    if (
        typeof connectionString !== "string" ||
        connectionString.trim() === ""
    ) {
        throw new Error("A valid database connection URL is required.");
    }

    const client = new Client({
        connectionString,
    });

    const { host, port, database } = client.connectionParameters;

    if (!host || !database) {
        throw new Error(
            "Database connection must specify a valid host and database."
        );
    }

    return {
        host: normalizeHost(host),
        port: Number(port),
        database: String(database),
    };
};

const assertSeparateDatabases = (testUrl, developmentUrl) => {
    if (!testUrl || !developmentUrl) {
        throw new Error(
            "Both test and development database URLs are required."
        );
    }

    const testTarget = getDatabaseTarget(testUrl);
    const developmentTarget = getDatabaseTarget(developmentUrl);

    const sameDatabase =
        testTarget.host === developmentTarget.host &&
        testTarget.port === developmentTarget.port &&
        testTarget.database === developmentTarget.database;

    if (sameDatabase) {
        throw new Error(
            "Test and development databases must have different database names. " +
            "Use a dedicated test database to prevent accidental data loss."
        );
    }
};

module.exports = {
    getDatabaseTarget,
    assertSeparateDatabases,
};