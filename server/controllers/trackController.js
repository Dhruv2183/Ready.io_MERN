const Track = require('../models/Track');
const Project = require('../models/Project');
const { v4: uuidv4 } = require('uuid');

// @desc    Get all tracks for a project
// @route   GET /api/tracks/:projectId
// @access  Private
exports.getTracks = async (req, res, next) => {
    try {
        const project = await Project.findById(req.params.projectId);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: 'Project not found'
            });
        }

        const tracks = await Track.find({ project: req.params.projectId })
            .sort({ order: 1 });

        res.json({
            success: true,
            count: tracks.length,
            data: tracks
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Create new track
// @route   POST /api/tracks
// @access  Private
exports.createTrack = async (req, res, next) => {
    try {
        const { projectId, name, instrument, color } = req.body;

        const project = await Project.findById(projectId);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: 'Project not found'
            });
        }

        // Get next order number
        const lastTrack = await Track.findOne({ project: projectId })
            .sort({ order: -1 });
        const nextOrder = lastTrack ? lastTrack.order + 1 : 0;

        const track = await Track.create({
            project: projectId,
            name: name || `Track ${nextOrder + 1}`,
            instrument: instrument || 'synth',
            color: color || getRandomColor(),
            order: nextOrder,
            notes: []
        });

        // Add track to project
        project.tracks.push(track._id);
        await project.save();

        res.status(201).json({
            success: true,
            data: track
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update track
// @route   PUT /api/tracks/:id
// @access  Private
exports.updateTrack = async (req, res, next) => {
    try {
        const allowedUpdates = ['name', 'instrument', 'color', 'volume', 'pan', 'muted', 'solo', 'order'];
        const updates = {};

        allowedUpdates.forEach(field => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        const track = await Track.findByIdAndUpdate(req.params.id, updates, {
            new: true,
            runValidators: true
        });

        if (!track) {
            return res.status(404).json({
                success: false,
                message: 'Track not found'
            });
        }

        res.json({
            success: true,
            data: track
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete track
// @route   DELETE /api/tracks/:id
// @access  Private
exports.deleteTrack = async (req, res, next) => {
    try {
        const track = await Track.findById(req.params.id);

        if (!track) {
            return res.status(404).json({
                success: false,
                message: 'Track not found'
            });
        }

        // Remove from project
        await Project.findByIdAndUpdate(track.project, {
            $pull: { tracks: track._id }
        });

        await track.deleteOne();

        res.json({
            success: true,
            message: 'Track deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Add note to track
// @route   POST /api/tracks/:id/notes
// @access  Private
exports.addNote = async (req, res, next) => {
    try {
        const { pitch, startTime, duration, velocity } = req.body;

        const note = {
            id: uuidv4(),
            pitch,
            startTime,
            duration,
            velocity: velocity || 100
        };

        const track = await Track.findByIdAndUpdate(
            req.params.id,
            { $push: { notes: note } },
            { new: true }
        );

        if (!track) {
            return res.status(404).json({
                success: false,
                message: 'Track not found'
            });
        }

        res.status(201).json({
            success: true,
            data: note
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update note in track
// @route   PUT /api/tracks/:id/notes/:noteId
// @access  Private
exports.updateNote = async (req, res, next) => {
    try {
        const { pitch, startTime, duration, velocity } = req.body;

        const track = await Track.findById(req.params.id);

        if (!track) {
            return res.status(404).json({
                success: false,
                message: 'Track not found'
            });
        }

        const noteIndex = track.notes.findIndex(n => n.id === req.params.noteId);

        if (noteIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Note not found'
            });
        }

        if (pitch !== undefined) track.notes[noteIndex].pitch = pitch;
        if (startTime !== undefined) track.notes[noteIndex].startTime = startTime;
        if (duration !== undefined) track.notes[noteIndex].duration = duration;
        if (velocity !== undefined) track.notes[noteIndex].velocity = velocity;

        await track.save();

        res.json({
            success: true,
            data: track.notes[noteIndex]
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete note from track
// @route   DELETE /api/tracks/:id/notes/:noteId
// @access  Private
exports.deleteNote = async (req, res, next) => {
    try {
        const track = await Track.findByIdAndUpdate(
            req.params.id,
            { $pull: { notes: { id: req.params.noteId } } },
            { new: true }
        );

        if (!track) {
            return res.status(404).json({
                success: false,
                message: 'Track not found'
            });
        }

        res.json({
            success: true,
            message: 'Note deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Batch update notes
// @route   PUT /api/tracks/:id/notes
// @access  Private
exports.batchUpdateNotes = async (req, res, next) => {
    try {
        const { notes } = req.body;

        const track = await Track.findByIdAndUpdate(
            req.params.id,
            { notes },
            { new: true }
        );

        if (!track) {
            return res.status(404).json({
                success: false,
                message: 'Track not found'
            });
        }

        res.json({
            success: true,
            data: track
        });
    } catch (error) {
        next(error);
    }
};

// Helper function to generate random track colors
function getRandomColor() {
    const colors = [
        '#6366f1', // Indigo
        '#8b5cf6', // Violet
        '#a855f7', // Purple
        '#ec4899', // Pink
        '#f43f5e', // Rose
        '#ef4444', // Red
        '#f97316', // Orange
        '#eab308', // Yellow
        '#22c55e', // Green
        '#14b8a6', // Teal
        '#06b6d4', // Cyan
        '#3b82f6'  // Blue
    ];
    return colors[Math.floor(Math.random() * colors.length)];
}
