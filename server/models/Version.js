const mongoose = require('mongoose');

const versionSchema = new mongoose.Schema({
    project: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Project',
        required: true
    },
    name: {
        type: String,
        required: [true, 'Version name is required'],
        trim: true,
        maxlength: [100, 'Version name cannot exceed 100 characters']
    },
    description: {
        type: String,
        trim: true,
        maxlength: [500, 'Description cannot exceed 500 characters'],
        default: ''
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    // Full snapshot of project state at this version
    snapshot: {
        bpm: Number,
        timeSignature: {
            numerator: Number,
            denominator: Number
        },
        key: String,
        scale: String,
        duration: Number,
        tracks: [{
            name: String,
            instrument: String,
            color: String,
            notes: [{
                id: String,
                pitch: Number,
                startTime: Number,
                duration: Number,
                velocity: Number
            }],
            volume: Number,
            pan: Number,
            muted: Boolean,
            solo: Boolean,
            order: Number
        }]
    },
    // Auto-save or manual save
    type: {
        type: String,
        enum: ['auto', 'manual', 'milestone'],
        default: 'manual'
    }
}, {
    timestamps: true
});

// Index for efficient version history queries
versionSchema.index({ project: 1, createdAt: -1 });

// Limit versions per project to prevent bloat
versionSchema.statics.cleanupOldVersions = async function (projectId, keepCount = 50) {
    const versions = await this.find({ project: projectId, type: 'auto' })
        .sort({ createdAt: -1 })
        .skip(keepCount)
        .select('_id');

    if (versions.length > 0) {
        await this.deleteMany({ _id: { $in: versions.map(v => v._id) } });
    }
};

module.exports = mongoose.model('Version', versionSchema);
