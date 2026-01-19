const express = require('express');
const router = express.Router();
const {
    getHarmonySuggestions,
    getChordSuggestions,
    getMelodyVariations,
    applySuggestion
} = require('../controllers/aiController');
const { protect } = require('../middleware/auth');

// All routes are protected
router.use(protect);

router.post('/harmonize', getHarmonySuggestions);
router.post('/chords', getChordSuggestions);
router.post('/melody', getMelodyVariations);
router.post('/apply', applySuggestion);

module.exports = router;
