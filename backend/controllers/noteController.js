const {
    createNote,
    getNotesByUserId,
    getNoteById,
    updateNote,
    deleteNote
} = require("../models/noteModel");

const createNoteController = async (req, res, next) => {
    try {
        const { title, content } = req.body;

        if (typeof title !== "string" || !title.trim()) {
            return res.status(400).json({
                success: false,
                message: "A valid note title is required"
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
        const note = await getNoteById(req.params.id, req.user.id);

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
        const { title, content } = req.body;

        if (
            typeof title !== "string" ||
            !title.trim() ||
            typeof content !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid title and content are required"
            });
        }

        const note = await updateNote(
            req.params.id,
            req.user.id,
            title.trim(),
            content
        );

        if (!note) {
            return res.status(404).json({
                success: false,
                message: "Note not found"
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
        const note = await deleteNote(req.params.id, req.user.id);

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
