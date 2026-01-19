const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Project name is required'],
        trim: true,
        maxlength: [100, 'Project name cannot exceed 100 characters']
    },
    description: {
        type: String,
        trim: true,
        maxlength: [500, 'Description cannot exceed 500 characters'],
        default: ''
    },
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    collaborators: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        role: {
            type: String,
            enum: ['editor', 'viewer'],
            default: 'editor'
        },
        joinedAt: {
            type: Date,
            default: Date.now
        }
    }],
    bpm: {
        type: Number,
        default: 120,
        min: [20, 'BPM must be at least 20'],
        max: [300, 'BPM cannot exceed 300']
    },
    timeSignature: {
        numerator: {
            type: Number,
            default: 4,
            min: 1,
            max: 16
        },
        denominator: {
            type: Number,
            default: 4,
            enum: [2, 4, 8, 16]
        }
    },
    key: {
        type: String,
        default: 'C',
        enum: ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
    },
    scale: {
        type: String,
        default: 'major',
        enum: ['major', 'minor', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'aeolian', 'locrian']
    },
    tracks: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Track'
    }],
    duration: {
        type: Number,
        default: 16, // Default 16 bars
        min: 1,
        max: 256
    },
    isPublic: {
        type: Boolean,
        default: false
    },
    tags: [{
        type: String,
        trim: true
    }],
    thumbnail: {
        type: String,
        default: ''
    },
    playCount: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

// Virtual for active collaborators count
projectSchema.virtual('collaboratorCount').get(function () {
    return this.collaborators.length + 1; // +1 for owner
});

// Index for searching
projectSchema.index({ name: 'text', description: 'text', tags: 'text' });

// Ensure virtuals are included in JSON
projectSchema.set('toJSON', { virtuals: true });
projectSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Project', projectSchema);
