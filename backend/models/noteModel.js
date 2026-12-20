const pool = require("../config/db");

const createNote = async (userId, title, content) => {
    const query = `
        INSERT INTO notes (user_id, title, content)
        VALUES ($1, $2, $3)
        RETURNING id, user_id, title, content, created_at,
                  updated_at::text AS updated_at;
    `;

    const result = await pool.query(query, [userId, title, content]);
    return result.rows[0];
};

const getNotesByUserId = async (userId) => {
    const query = `
        SELECT id, user_id, title, content, created_at,
               updated_at::text AS updated_at
        FROM notes
        WHERE user_id = $1
        ORDER BY updated_at DESC;
    `;

    const result = await pool.query(query, [userId]);
    return result.rows;
};

const getNoteById = async (noteId, userId) => {
    const query = `
        SELECT id, user_id, title, content, created_at,
               updated_at::text AS updated_at
        FROM notes
        WHERE id = $1 AND user_id = $2;
    `;

    const result = await pool.query(query, [noteId, userId]);
    return result.rows[0];
};

const updateNote = async (
    noteId,
    userId,
    title,
    content,
    expectedUpdatedAt
) => {
    const query = `
        UPDATE notes
        SET title = $1,
            content = $2,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $3
          AND user_id = $4
          AND updated_at = $5::timestamptz
        RETURNING id, user_id, title, content, created_at,
                  updated_at::text AS updated_at;
    `;

    const result = await pool.query(query, [
        title,
        content,
        noteId,
        userId,
        expectedUpdatedAt
    ]);

    return result.rows[0];
};

const deleteNote = async (noteId, userId) => {
    const query = `
        DELETE FROM notes
        WHERE id = $1 AND user_id = $2
        RETURNING *;
    `;

    const result = await pool.query(query, [noteId, userId]);
    return result.rows[0];
};

module.exports = {
    createNote,
    getNotesByUserId,
    getNoteById,
    updateNote,
    deleteNote
};
