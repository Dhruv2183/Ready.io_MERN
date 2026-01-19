const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema({
    id: {
        type: String,
        required: true
    },
    pitch: {
        type: Number,
        required: true,
        min: 0,
        max: 127 // MIDI standard
    },
    startTime: {
        type: Number,
        required: true,
        min: 0 // In ticks
    },
    duration: {
        type: Number,
        required: true,
        min: 1 // In ticks
    },
    velocity: {
        type: Number,
        default: 100,
        min: 0,
        max: 127
    }
}, { _id: false });

const trackSchema = new mongoose.Schema({
    project: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Project',
        required: true
    },
    name: {
        type: String,
        required: [true, 'Track name is required'],
        trim: true,
        maxlength: [50, 'Track name cannot exceed 50 characters']
    },
    instrument: {
        type: String,
        default: 'synth',
        enum: [
            'synth',
            'piano',
            'bass',
            'strings',
            'pad',
            'lead',
            'pluck',
            'drums',
            'organ',
            'brass'
        ]
    },
    color: {
        type: String,
        default: '#6366f1',
        match: [/^#[0-9A-Fa-f]{6}$/, 'Invalid color format']
    },
    notes: [noteSchema],
    volume: {
        type: Number,
        default: 0.8,
        min: 0,
        max: 1
    },
    pan: {
        type: Number,
        default: 0,
        min: -1,
        max: 1
    },
    muted: {
        type: Boolean,
        default: false
    },
    solo: {
        type: Boolean,
        default: false
    },
    order: {
        type: Number,
        default: 0
    },
    // For AI-generated suggestions
    isAiSuggestion: {
        type: Boolean,
        default: false
    },
    aiPrompt: {
        type: String,
        default: ''
    }
}, {
    timestamps: true
});

// Index for efficient queries
trackSchema.index({ project: 1, order: 1 });

module.exports = mongoose.model('Track', trackSchema);
