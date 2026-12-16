
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");

const {
    createNoteController,
    getNotesController,
    getNoteController,
    updateNoteController,
    deleteNoteController
} = require("../controllers/noteController");

router.use(authenticateToken);

router.post("/", createNoteController);
router.get("/", getNotesController);
router.get("/:id", getNoteController);
router.put("/:id", updateNoteController);
router.delete("/:id", deleteNoteController);

module.exports = router;
