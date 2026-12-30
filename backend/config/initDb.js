const pool = require("./db");

const createUsersTable = `
    CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );
`;

const createNotesTable = `
    CREATE TABLE IF NOT EXISTS notes (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        title VARCHAR(255) NOT NULL,
        content TEXT,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

        CONSTRAINT fk_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
`;

const initializeDatabase = async () => {
    try {
        await pool.query(createUsersTable);
        console.log("Users table created successfully!");

        await pool.query(createNotesTable);
        console.log("Notes table created successfully!");

        await pool.query(`
    ALTER TABLE notes
    ADD COLUMN IF NOT EXISTS client_request_id UUID;
`);

await pool.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS
    notes_user_client_request_id_unique
    ON notes (user_id, client_request_id)
    WHERE client_request_id IS NOT NULL;
`);

await pool.query(`
    CREATE TABLE IF NOT EXISTS note_create_requests (
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        client_request_id UUID NOT NULL,
        note_id INTEGER REFERENCES notes(id) ON DELETE SET NULL,
        PRIMARY KEY (user_id, client_request_id)
    );
`);

await pool.query(`
    INSERT INTO note_create_requests (user_id, client_request_id, note_id)
    SELECT user_id, client_request_id, id
    FROM notes
    WHERE client_request_id IS NOT NULL
    ON CONFLICT (user_id, client_request_id) DO NOTHING;
`);

    } catch (error) {
        console.error("Database initialization failed:", error.message);
        throw error;
    }
};

module.exports = initializeDatabase;
