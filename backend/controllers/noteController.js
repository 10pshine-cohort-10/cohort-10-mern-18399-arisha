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

const isValidTimestamp = (value) => {
    if (typeof value !== "string") {
        return false;
    }

    const match = value.match(
        /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,6}))?(Z|[+-]\d{2}:\d{2})$/
    );

    if (!match) {
        return false;
    }

    const [
        ,
        year,
        month,
        day,
        hour,
        minute,
        second,
        ,
        timezone
    ] = match;

    const y = Number(year);
    const m = Number(month);
    const d = Number(day);
    const h = Number(hour);
    const min = Number(minute);
    const sec = Number(second);

    if (
      y < 1 ||
      m < 1 || m > 12 ||
      h > 23 ||
      min > 59 ||
      sec > 59
) {
        return false;
    }

    const leapYear =
        y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);

    const daysInMonth = [
        31,
        leapYear ? 29 : 28,
        31, 30, 31, 30,
        31, 31, 30, 31, 30, 31
    ];

    if (d < 1 || d > daysInMonth[m - 1]) {
        return false;
    }

    if (timezone !== "Z") {
        const offsetMatch = timezone.match(
            /^[+-](\d{2}):(\d{2})$/
        );

        const offsetHours = Number(offsetMatch[1]);
        const offsetMinutes = Number(offsetMatch[2]);

        if (
        offsetHours > 15 ||
        offsetMinutes > 59
    ) {
            return false;
        }
    }

    return true;
};

const createNoteController = async (req, res, next) => {
    try {
        const { title, content, clientRequestId } = req.body || {};
        if (
    clientRequestId !== undefined &&
    (
        typeof clientRequestId !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(clientRequestId)
    )
) {
    return res.status(400).json({
        success: false,
        message: "A valid client request ID is required",
    });
}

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
       content || "",
       clientRequestId
);

     if (!note) {
    return res.status(409).json({
        success: false,
        message: "This create request was already used and its note has been deleted."
    });
}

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

        // Keep older clients compatible when no timestamp is supplied.
        if (
            expectedUpdatedAt !== undefined &&
            !isValidTimestamp(expectedUpdatedAt)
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
                message: "This note was updated elsewhere. Your changes have not been saved."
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
        const { expectedUpdatedAt } = req.body || {};

        if (!isValidNoteId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid note ID"
            });
        }

        if (
            expectedUpdatedAt !== undefined &&
            !isValidTimestamp(expectedUpdatedAt)
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid original note timestamp is required"
            });
        }

        const note = await deleteNote(
            id,
            req.user.id,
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
                message: "This note was updated elsewhere. Review the latest version before deleting it."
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
