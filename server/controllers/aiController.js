const aiService = require('../services/aiService');
const Track = require('../models/Track');
const Project = require('../models/Project');

// @desc    Get harmony suggestions for a track
// @route   POST /api/ai/harmonize
// @access  Private
exports.getHarmonySuggestions = async (req, res, next) => {
    try {
        const { trackId, projectId } = req.body;

        const track = await Track.findById(trackId);
        if (!track) {
            return res.status(404).json({
                success: false,
                message: 'Track not found'
            });
        }

        if (track.notes.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Track has no notes to harmonize'
            });
        }

        const project = await Project.findById(projectId || track.project);
        const projectSettings = {
            key: project?.key || 'C',
            scale: project?.scale || 'major',
            bpm: project?.bpm || 120
        };

        const suggestions = await aiService.suggestHarmony(track.notes, projectSettings);

        res.json({
            success: true,
            data: suggestions
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get chord progression suggestions
// @route   POST /api/ai/chords
// @access  Private
exports.getChordSuggestions = async (req, res, next) => {
    try {
        const { key, scale, mood, bars, projectId } = req.body;

        let settings = { key, scale, mood, bars };

        // Use project settings if projectId provided
        if (projectId) {
            const project = await Project.findById(projectId);
            if (project) {
                settings = {
                    key: key || project.key,
                    scale: scale || project.scale,
                    mood: mood || 'neutral',
                    bars: bars || project.duration || 4
                };
            }
        }

        const suggestions = await aiService.suggestChordProgression(settings);

        res.json({
            success: true,
            data: suggestions
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get melody variation suggestions
// @route   POST /api/ai/melody
// @access  Private
exports.getMelodyVariations = async (req, res, next) => {
    try {
        const { trackId, style } = req.body;

        const track = await Track.findById(trackId);
        if (!track) {
            return res.status(404).json({
                success: false,
                message: 'Track not found'
            });
        }

        if (track.notes.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Track has no notes to vary'
            });
        }

        const variations = await aiService.suggestMelodyVariation(track.notes, style);

        res.json({
            success: true,
            data: variations
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Apply AI suggestion to track
// @route   POST /api/ai/apply
// @access  Private
exports.applySuggestion = async (req, res, next) => {
    try {
        const { trackId, notes, createNewTrack, projectId, trackName } = req.body;

        if (createNewTrack) {
            // Create new track with AI-generated notes
            const lastTrack = await Track.findOne({ project: projectId })
                .sort({ order: -1 });
            const nextOrder = lastTrack ? lastTrack.order + 1 : 0;

            const newTrack = await Track.create({
                project: projectId,
                name: trackName || `AI Harmony ${nextOrder + 1}`,
                instrument: 'synth',
                color: '#a855f7', // Purple for AI tracks
                order: nextOrder,
                notes: notes,
                isAiSuggestion: true
            });

            await Project.findByIdAndUpdate(projectId, {
                $push: { tracks: newTrack._id }
            });

            return res.status(201).json({
                success: true,
                data: newTrack
            });
        }

        // Add to existing track
        const track = await Track.findById(trackId);
        if (!track) {
            return res.status(404).json({
                success: false,
                message: 'Track not found'
            });
        }

        track.notes = [...track.notes, ...notes];
        await track.save();

        res.json({
            success: true,
            data: track
        });
    } catch (error) {
        next(error);
    }
};
