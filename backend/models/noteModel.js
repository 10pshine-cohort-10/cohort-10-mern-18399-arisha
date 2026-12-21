const pool = require("../config/db");

const timestampProjection = `
    to_char(
        created_at,
        'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
    ) AS created_at,
    to_char(
        updated_at,
        'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
    ) AS updated_at
`;

const createNote = async (
    userId,
    title,
    content,
    clientRequestId
) => {
    const query = `
        INSERT INTO notes (
            user_id,
            title,
            content,
            created_at,
            updated_at,
            client_request_id
        )
        VALUES (
            $1,
            $2,
            $3,
            CURRENT_TIMESTAMP AT TIME ZONE 'UTC',
            CURRENT_TIMESTAMP AT TIME ZONE 'UTC',
            $4
        )
        ON CONFLICT (user_id, client_request_id)
        WHERE client_request_id IS NOT NULL
        DO UPDATE SET
            client_request_id = EXCLUDED.client_request_id
        RETURNING id, user_id, title, content,
                  ${timestampProjection};
    `;

    const result = await pool.query(query, [
        userId,
        title,
        content,
        clientRequestId ?? null,
    ]);

    return result.rows[0];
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
            updated_at = CURRENT_TIMESTAMP AT TIME ZONE 'UTC'
        WHERE id = $3
          AND user_id = $4
          AND (
              $5::text IS NULL
              OR updated_at = (
                  $5::timestamptz AT TIME ZONE 'UTC'
              )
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
              OR updated_at = (
                  $3::timestamptz AT TIME ZONE 'UTC'
              )
          )
        RETURNING *;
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
