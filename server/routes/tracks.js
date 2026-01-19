const express = require('express');
const router = express.Router();
const {
    getTracks,
    createTrack,
    updateTrack,
    deleteTrack,
    addNote,
    updateNote,
    deleteNote,
    batchUpdateNotes
} = require('../controllers/trackController');
const { protect } = require('../middleware/auth');

// All routes are protected
router.use(protect);

router.get('/:projectId', getTracks);
router.post('/', createTrack);

router.route('/:id')
    .put(updateTrack)
    .delete(deleteTrack);

// Note operations
router.route('/:id/notes')
    .post(addNote)
    .put(batchUpdateNotes);

router.route('/:id/notes/:noteId')
    .put(updateNote)
    .delete(deleteNote);

module.exports = router;
