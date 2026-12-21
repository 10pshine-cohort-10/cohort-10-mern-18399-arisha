const pool = require("../config/db");

const userTimestampProjection = `
    to_char(
        created_at AT TIME ZONE 'UTC',
        'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
    ) AS created_at
`;

const createUser = async (name, email, hashedPassword) => {
    try {
        const query = `
            INSERT INTO users (name, email, password)
            VALUES ($1, $2, $3)
            RETURNING id, name, email, ${userTimestampProjection};
        `;

        const result = await pool.query(query, [
            name,
            email,
            hashedPassword
        ]);

        return result.rows[0];

    } catch (error) {
        throw error;
    }
};

const findUserByEmail = async (email) => {
    try {
        const query = `
            SELECT id, name, email, password,
            ${userTimestampProjection}
            FROM users
            WHERE email = $1;
        `;

        const result = await pool.query(query, [email]);

        return result.rows[0];

    } catch (error) {
        throw error;
    }
};

const findUserById = async (id) => {
    try {
        const query = `
            SELECT id, name, email,
            ${userTimestampProjection}
            FROM users
            WHERE id = $1;
        `;

        const result = await pool.query(query, [id]);

        return result.rows[0];

    } catch (error) {
        throw error;
    }
};

module.exports = {
    createUser,
    findUserByEmail,
    findUserById
};
