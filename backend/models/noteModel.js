const pool = require("../config/db");

const timestampProjection = `
    to_char(
        created_at AT TIME ZONE 'UTC',
        'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
    ) AS created_at,
    to_char(
        updated_at AT TIME ZONE 'UTC',
        'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
    ) AS updated_at
`;


const createNote = async (userId, title, content, clientRequestId) => {
    if (!clientRequestId) {
        const result = await pool.query(
            `INSERT INTO notes (user_id, title, content, created_at, updated_at)
             VALUES ($1, $2, $3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
             RETURNING id, user_id, title, content, ${timestampProjection}`,
            [userId, title, content]
        );

        return result.rows[0];
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const request = await client.query(
            `INSERT INTO note_create_requests (user_id, client_request_id)
             VALUES ($1, $2)
             ON CONFLICT (user_id, client_request_id) DO NOTHING
             RETURNING client_request_id`,
            [userId, clientRequestId]
        );

        if (request.rowCount === 0) {
            const existing = await client.query(
                `SELECT n.id, n.user_id, n.title, n.content,
                        ${timestampProjection}
                 FROM note_create_requests r
                 JOIN notes n ON n.id = r.note_id
                 WHERE r.user_id = $1 AND r.client_request_id = $2`,
                [userId, clientRequestId]
            );

            await client.query("COMMIT");
            return existing.rows[0] || null;
        }

        const result = await client.query(
            `INSERT INTO notes (user_id, title, content, created_at, updated_at)
             VALUES ($1, $2, $3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
             RETURNING id, user_id, title, content, ${timestampProjection}`,
            [userId, title, content]
        );

        await client.query(
            `UPDATE note_create_requests
             SET note_id = $1
             WHERE user_id = $2 AND client_request_id = $3`,
            [result.rows[0].id, userId, clientRequestId]
        );

        await client.query("COMMIT");
        return result.rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

const getNotesByUserId = async (userId) => {
    const query = `
        SELECT id, user_id, title, content,
               ${timestampProjection}
        FROM notes
        WHERE user_id = $1
        ORDER BY updated_at DESC;
    `;

    const result = await pool.query(query, [userId]);
    return result.rows;
};

const getNoteById = async (noteId, userId) => {
    const query = `
        SELECT id, user_id, title, content,
               ${timestampProjection}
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
          AND (
              $5::text IS NULL
              OR updated_at = $5::timestamptz
          )
        RETURNING id, user_id, title, content,
                  ${timestampProjection};
    `;

    const result = await pool.query(query, [
        title,
        content,
        noteId,
        userId,
        expectedUpdatedAt ?? null,
    ]);

    return result.rows[0];
};

const deleteNote = async (
    noteId,
    userId,
    expectedUpdatedAt
) => {
    const query = `
        DELETE FROM notes
        WHERE id = $1
          AND user_id = $2
          AND (
              $3::text IS NULL
              OR updated_at = $3::timestamptz
          )
        RETURNING id, user_id, title, content,
                  ${timestampProjection};
    `;

    const result = await pool.query(query, [
        noteId,
        userId,
        expectedUpdatedAt ?? null,
    ]);

    return result.rows[0];
};

module.exports = {
    createNote,
    getNotesByUserId,
    getNoteById,
    updateNote,
    deleteNote,
};
