const express = require('express');
const router = express.Router();
const {
    getProjects,
    getPublicProjects,
    getProject,
    createProject,
    updateProject,
    deleteProject,
    inviteCollaborator,
    removeCollaborator
} = require('../controllers/projectController');
const { protect, optionalAuth } = require('../middleware/auth');

// Public routes
router.get('/public', optionalAuth, getPublicProjects);

// Protected routes
router.route('/')
    .get(protect, getProjects)
    .post(protect, createProject);

router.route('/:id')
    .get(protect, getProject)
    .put(protect, updateProject)
    .delete(protect, deleteProject);

router.post('/:id/invite', protect, inviteCollaborator);
router.delete('/:id/collaborators/:userId', protect, removeCollaborator);

module.exports = router;
