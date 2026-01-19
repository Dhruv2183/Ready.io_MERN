const Project = require('../models/Project');
const Track = require('../models/Track');
const Version = require('../models/Version');
const User = require('../models/User');

// @desc    Get all projects for current user
// @route   GET /api/projects
// @access  Private
exports.getProjects = async (req, res, next) => {
    try {
        const projects = await Project.find({
            $or: [
                { owner: req.user._id },
                { 'collaborators.user': req.user._id }
            ]
        })
            .populate('owner', 'username avatar')
            .populate('collaborators.user', 'username avatar')
            .sort({ updatedAt: -1 });

        res.json({
            success: true,
            count: projects.length,
            data: projects
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get public projects
// @route   GET /api/projects/public
// @access  Public
exports.getPublicProjects = async (req, res, next) => {
    try {
        const { search, limit = 20, page = 1 } = req.query;

        const query = { isPublic: true };

        if (search) {
            query.$text = { $search: search };
        }

        const projects = await Project.find(query)
            .populate('owner', 'username avatar')
            .sort({ playCount: -1, createdAt: -1 })
            .limit(parseInt(limit))
            .skip((parseInt(page) - 1) * parseInt(limit));

        const total = await Project.countDocuments(query);

        res.json({
            success: true,
            count: projects.length,
            total,
            pages: Math.ceil(total / parseInt(limit)),
            data: projects
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get single project
// @route   GET /api/projects/:id
// @access  Private
exports.getProject = async (req, res, next) => {
    try {
        const project = await Project.findById(req.params.id)
            .populate('owner', 'username avatar email')
            .populate('collaborators.user', 'username avatar email isOnline')
            .populate({
                path: 'tracks',
                options: { sort: { order: 1 } }
            });

        if (!project) {
            return res.status(404).json({
                success: false,
                message: 'Project not found'
            });
        }

        // Check access
        const isOwner = project.owner._id.toString() === req.user._id.toString();
        const isCollaborator = project.collaborators.some(
            c => c.user._id.toString() === req.user._id.toString()
        );

        if (!isOwner && !isCollaborator && !project.isPublic) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to access this project'
            });
        }

        // Increment play count for public projects
        if (project.isPublic && !isOwner && !isCollaborator) {
            project.playCount += 1;
            await project.save();
        }

        res.json({
            success: true,
            data: project
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Create new project
// @route   POST /api/projects
// @access  Private
exports.createProject = async (req, res, next) => {
    try {
        const { name, description, bpm, timeSignature, key, scale, isPublic, tags } = req.body;

        // Create project
        const project = await Project.create({
            name: name || 'Untitled Project',
            description,
            owner: req.user._id,
            bpm: bpm || 120,
            timeSignature: timeSignature || { numerator: 4, denominator: 4 },
            key: key || 'C',
            scale: scale || 'major',
            isPublic: isPublic || false,
            tags: tags || []
        });

        // Create default track
        const defaultTrack = await Track.create({
            project: project._id,
            name: 'Track 1',
            instrument: 'synth',
            color: '#6366f1',
            notes: [],
            order: 0
        });

        project.tracks = [defaultTrack._id];
        await project.save();

        // Add project to user's projects
        await User.findByIdAndUpdate(req.user._id, {
            $push: { projects: project._id }
        });

        // Populate and return
        const populatedProject = await Project.findById(project._id)
            .populate('owner', 'username avatar')
            .populate('tracks');

        res.status(201).json({
            success: true,
            data: populatedProject
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update project
// @route   PUT /api/projects/:id
// @access  Private
exports.updateProject = async (req, res, next) => {
    try {
        let project = await Project.findById(req.params.id);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: 'Project not found'
            });
        }

        // Check ownership
        if (project.owner.toString() !== req.user._id.toString()) {
            // Check if editor collaborator
            const isEditor = project.collaborators.some(
                c => c.user.toString() === req.user._id.toString() && c.role === 'editor'
            );

            if (!isEditor) {
                return res.status(403).json({
                    success: false,
                    message: 'Not authorized to update this project'
                });
            }
        }

        const allowedUpdates = ['name', 'description', 'bpm', 'timeSignature', 'key', 'scale', 'isPublic', 'tags', 'duration'];
        const updates = {};

        allowedUpdates.forEach(field => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        project = await Project.findByIdAndUpdate(req.params.id, updates, {
            new: true,
            runValidators: true
        })
            .populate('owner', 'username avatar')
            .populate('collaborators.user', 'username avatar')
            .populate('tracks');

        res.json({
            success: true,
            data: project
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete project
// @route   DELETE /api/projects/:id
// @access  Private
exports.deleteProject = async (req, res, next) => {
    try {
        const project = await Project.findById(req.params.id);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: 'Project not found'
            });
        }

        // Only owner can delete
        if (project.owner.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this project'
            });
        }

        // Delete all tracks
        await Track.deleteMany({ project: project._id });

        // Delete all versions
        await Version.deleteMany({ project: project._id });

        // Remove from owner's projects
        await User.findByIdAndUpdate(req.user._id, {
            $pull: { projects: project._id }
        });

        // Delete project
        await project.deleteOne();

        res.json({
            success: true,
            message: 'Project deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Invite collaborator
// @route   POST /api/projects/:id/invite
// @access  Private
exports.inviteCollaborator = async (req, res, next) => {
    try {
        const { email, role = 'editor' } = req.body;

        const project = await Project.findById(req.params.id);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: 'Project not found'
            });
        }

        // Only owner can invite
        if (project.owner.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Only project owner can invite collaborators'
            });
        }

        // Find user by email
        const userToInvite = await User.findOne({ email });

        if (!userToInvite) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Check if already a collaborator
        const alreadyCollaborator = project.collaborators.some(
            c => c.user.toString() === userToInvite._id.toString()
        );

        if (alreadyCollaborator) {
            return res.status(400).json({
                success: false,
                message: 'User is already a collaborator'
            });
        }

        // Can't invite yourself
        if (userToInvite._id.toString() === req.user._id.toString()) {
            return res.status(400).json({
                success: false,
                message: 'Cannot invite yourself'
            });
        }

        // Add collaborator
        project.collaborators.push({
            user: userToInvite._id,
            role
        });

        await project.save();

        const updatedProject = await Project.findById(project._id)
            .populate('owner', 'username avatar')
            .populate('collaborators.user', 'username avatar email');

        res.json({
            success: true,
            data: updatedProject
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Remove collaborator
// @route   DELETE /api/projects/:id/collaborators/:userId
// @access  Private
exports.removeCollaborator = async (req, res, next) => {
    try {
        const project = await Project.findById(req.params.id);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: 'Project not found'
            });
        }

        // Only owner can remove collaborators
        if (project.owner.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Only project owner can remove collaborators'
            });
        }

        project.collaborators = project.collaborators.filter(
            c => c.user.toString() !== req.params.userId
        );

        await project.save();

        res.json({
            success: true,
            message: 'Collaborator removed'
        });
    } catch (error) {
        next(error);
    }
};
