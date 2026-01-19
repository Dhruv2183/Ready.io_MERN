const express = require('express');
const router = express.Router();
const path = require('path');
const audioExportService = require('../services/audioExport');
const Track = require('../models/Track');
const Project = require('../models/Project');
const { protect } = require('../middleware/auth');

// All routes are protected
router.use(protect);

// @desc    Export project as MIDI
// @route   POST /api/export/midi
// @access  Private
router.post('/midi', async (req, res, next) => {
    try {
        const { projectId } = req.body;

        const project = await Project.findById(projectId).populate('tracks');
        if (!project) {
            return res.status(404).json({
                success: false,
                message: 'Project not found'
            });
        }

        const result = await audioExportService.exportToMidi(
            project.tracks,
            { bpm: project.bpm },
            project.name
        );

        res.json({
            success: true,
            data: {
                ...result,
                downloadUrl: `/api/export/download/${result.filename}`
            }
        });
    } catch (error) {
        next(error);
    }
});

// @desc    Export project as WAV
// @route   POST /api/export/wav
// @access  Private
router.post('/wav', async (req, res, next) => {
    try {
        const { projectId } = req.body;

        const project = await Project.findById(projectId).populate('tracks');
        if (!project) {
            return res.status(404).json({
                success: false,
                message: 'Project not found'
            });
        }

        const result = await audioExportService.exportToWav(
            project.tracks,
            { bpm: project.bpm },
            project.name
        );

        res.json({
            success: true,
            data: {
                ...result,
                downloadUrl: `/api/export/download/${result.filename}`
            }
        });
    } catch (error) {
        next(error);
    }
});

// @desc    Export project as MP3
// @route   POST /api/export/mp3
// @access  Private
router.post('/mp3', async (req, res, next) => {
    try {
        const { projectId } = req.body;

        const project = await Project.findById(projectId).populate('tracks');
        if (!project) {
            return res.status(404).json({
                success: false,
                message: 'Project not found'
            });
        }

        const result = await audioExportService.exportToMp3(
            project.tracks,
            { bpm: project.bpm },
            project.name
        );

        res.json({
            success: true,
            data: {
                ...result,
                downloadUrl: `/api/export/download/${result.filename}`
            }
        });
    } catch (error) {
        next(error);
    }
});

// @desc    Download exported file
// @route   GET /api/export/download/:filename
// @access  Private
router.get('/download/:filename', async (req, res, next) => {
    try {
        const filepath = await audioExportService.getExportFile(req.params.filename);

        if (!filepath) {
            return res.status(404).json({
                success: false,
                message: 'File not found'
            });
        }

        res.download(filepath);
    } catch (error) {
        next(error);
    }
});

module.exports = router;
