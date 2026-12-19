const { Client } = require("pg");

const getDatabaseTarget = (connectionString) => {
    const client = new Client({
        connectionString,
    });

    const { host, database } = client.connectionParameters;

    if (!host || !database) {
        throw new Error(
            "Database connection must specify a valid host and database."
        );
    }

    const hostValue = String(host);

    return {
        host: hostValue.startsWith("/")
            ? hostValue
            : hostValue.toLowerCase(),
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

    if (testTarget.database === developmentTarget.database) {
        throw new Error(
            "Test and development databases must have different database names."
        );
    }
};

module.exports = {
    getDatabaseTarget,
    assertSeparateDatabases,
};
