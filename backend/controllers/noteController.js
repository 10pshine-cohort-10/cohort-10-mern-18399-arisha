const {
    createNote,
    getNotesByUserId,
    getNoteById,
    updateNote,
    deleteNote
} = require("../models/noteModel");

// Validate PostgreSQL INTEGER IDs (positive 32-bit integers)
const isValidNoteId = (id) => {
    return (
        typeof id === "string" &&
        /^[1-9]\d*$/.test(id) &&
        Number.isSafeInteger(Number(id)) &&
        Number(id) <= 2147483647
    );
};

const createNoteController = async (req, res, next) => {
    try {
        const { title, content } = req.body || {};

        if (
            typeof title !== "string" ||
            !title.trim() ||
            Array.from(title.trim()).length > 255
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid note title of at most 255 characters is required"
            });
        }

        if (content !== undefined && typeof content !== "string") {
            return res.status(400).json({
                success: false,
                message: "Note content must be a string"
            });
        }

        const note = await createNote(
            req.user.id,
            title.trim(),
            content || ""
        );

        res.status(201).json({
            success: true,
            message: "Note created successfully",
            note
        });

    } catch (error) {
        next(error);
    }
};

const getNotesController = async (req, res, next) => {
    try {
        const notes = await getNotesByUserId(req.user.id);

        res.status(200).json({
            success: true,
            message: "Notes fetched successfully",
            notes
        });

    } catch (error) {
        next(error);
    }
};

const getNoteController = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!isValidNoteId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid note ID"
            });
        }

        const note = await getNoteById(id, req.user.id);

        if (!note) {
            return res.status(404).json({
                success: false,
                message: "Note not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Note fetched successfully",
            note
        });

    } catch (error) {
        next(error);
    }
};


const updateNoteController = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { title, content, expectedUpdatedAt } = req.body || {};

        if (!isValidNoteId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid note ID"
            });
        }

        if (
            typeof title !== "string" ||
            !title.trim() ||
            Array.from(title.trim()).length > 255 ||
            typeof content !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid title (maximum 255 characters) and content are required"
            });
        }

        if (
            typeof expectedUpdatedAt !== "string" ||
            Number.isNaN(Date.parse(expectedUpdatedAt))
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid original note timestamp is required"
            });
        }

        const note = await updateNote(
            id,
            req.user.id,
            title.trim(),
            content,
            expectedUpdatedAt
        );

        if (!note) {
            const existingNote = await getNoteById(id, req.user.id);

            if (!existingNote) {
                return res.status(404).json({
                    success: false,
                    message: "Note not found"
                });
            }

            return res.status(409).json({
                success: false,
                message: "This note was updated elsewhere. Your changes have not been saved. Close and reopen the note to view the latest version."
            });
        }

        res.status(200).json({
            success: true,
            message: "Note updated successfully",
            note
        });

    } catch (error) {
        next(error);
    }
};

const deleteNoteController = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!isValidNoteId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid note ID"
            });
        }

        const note = await deleteNote(id, req.user.id);

        if (!note) {
            return res.status(404).json({
                success: false,
                message: "Note not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Note deleted successfully"
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    createNoteController,
    getNotesController,
    getNoteController,
    updateNoteController,
    deleteNoteController
};
