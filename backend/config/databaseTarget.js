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
        host: String(host).toLowerCase().replace(/\.$/, ""),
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
        testTarget.database === developmentTarget.database;

    const sameEndpoint =
        testTarget.host === developmentTarget.host &&
        testTarget.port === developmentTarget.port;

    if (sameDatabase) {
        throw new Error(
            "Test and development database names must be different."
        );
    }

    if (sameEndpoint) {
        throw new Error(
            "Test and development databases must use separate database endpoints."
        );
    }
};

module.exports = {
    getDatabaseTarget,
    assertSeparateDatabases,
};
