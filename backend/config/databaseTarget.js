const { Client } = require("pg");

const getDatabaseTarget = (connectionString) => {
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
        host: String(host).toLowerCase(),
        port: Number(port),
        // PostgreSQL database names can be case-sensitive.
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

    // Conservatively reject matching database names even when hostnames
    // differ, since localhost and 127.0.0.1 can reach the same server.
    const sameDatabase =
        testTarget.database === developmentTarget.database;

    if (sameDatabase) {
        throw new Error(
            "Test and development database names must be different."
        );
    }
};

module.exports = {
    getDatabaseTarget,
    assertSeparateDatabases,
};
