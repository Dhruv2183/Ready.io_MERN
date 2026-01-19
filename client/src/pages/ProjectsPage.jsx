import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Plus,
    FolderOpen,
    Users,
    Clock,
    MoreVertical,
    Trash2,
    Edit2,
    Music,
    Play,
    Sparkles,
} from 'lucide-react';
import useUserStore from '../store/userStore';
import useProjectStore from '../store/projectStore';
import Button from '../components/UI/Button';
import Modal from '../components/UI/Modal';
import './ProjectsPage.css';

// Import thumbnail images
import summerVibesThumbnail from '../assets/thumbnails/summer_vibes.png';
import midnightJazzThumbnail from '../assets/thumbnails/midnight_jazz.png';
import electronicDreamsThumbnail from '../assets/thumbnails/electronic_dreams.png';
import defaultMusicThumbnail from '../assets/thumbnails/default_music.png';

// Thumbnail mapping for project types
const THUMBNAIL_MAP = {
    'Summer Vibes': summerVibesThumbnail,
    'Midnight Jazz': midnightJazzThumbnail,
    'Electronic Dreams': electronicDreamsThumbnail,
};

// Function to get thumbnail based on project name or genre keywords
const getThumbnail = (projectName) => {
    // Check direct match first
    if (THUMBNAIL_MAP[projectName]) {
        return THUMBNAIL_MAP[projectName];
    }

    // Check for keywords
    const lower = projectName.toLowerCase();
    if (lower.includes('summer') || lower.includes('vibe') || lower.includes('chill')) {
        return summerVibesThumbnail;
    }
    if (lower.includes('jazz') || lower.includes('midnight') || lower.includes('blues')) {
        return midnightJazzThumbnail;
    }
    if (lower.includes('electronic') || lower.includes('dream') || lower.includes('synth') || lower.includes('edm')) {
        return electronicDreamsThumbnail;
    }

    // Default thumbnail
    return defaultMusicThumbnail;
};

// Demo projects for testing without backend
const DEMO_PROJECTS = [
    {
        _id: 'demo-project-1',
        name: 'Summer Vibes',
        bpm: 120,
        key: 'C',
        scale: 'Major',
        updatedAt: new Date().toISOString(),
        collaborators: [],
        thumbnail: summerVibesThumbnail,
    },
    {
        _id: 'demo-project-2',
        name: 'Midnight Jazz',
        bpm: 90,
        key: 'A',
        scale: 'Minor',
        updatedAt: new Date(Date.now() - 86400000).toISOString(),
        collaborators: [{ _id: '1' }, { _id: '2' }],
        thumbnail: midnightJazzThumbnail,
    },
    {
        _id: 'demo-project-3',
        name: 'Electronic Dreams',
        bpm: 140,
        key: 'F#',
        scale: 'Minor',
        updatedAt: new Date(Date.now() - 172800000).toISOString(),
        collaborators: [{ _id: '1' }],
        thumbnail: electronicDreamsThumbnail,
    },
];

export default function ProjectsPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { user, token, isDemo } = useUserStore();
    const { projects, fetchProjects, createProject, deleteProject, isLoading } = useProjectStore();

    const [showNewModal, setShowNewModal] = useState(searchParams.get('new') === 'true');
    const [newProjectName, setNewProjectName] = useState('');
    const [newProjectBpm, setNewProjectBpm] = useState(120);
    const [newProjectKey, setNewProjectKey] = useState('C');
    const [creating, setCreating] = useState(false);
    const [demoProjects, setDemoProjects] = useState(DEMO_PROJECTS);

    // Display demo projects in demo mode, otherwise fetch from API
    const displayProjects = isDemo ? demoProjects : projects;

    useEffect(() => {
        if (token && !isDemo) {
            fetchProjects(token);
        }
    }, [token, isDemo, fetchProjects]);

    const handleCreateProject = async () => {
        setCreating(true);

        // In demo mode, just add a new demo project locally
        if (isDemo) {
            const newDemoProject = {
                _id: `demo-project-${Date.now()}`,
                name: newProjectName || 'Untitled Project',
                bpm: newProjectBpm,
                key: newProjectKey,
                scale: 'Major',
                updatedAt: new Date().toISOString(),
                collaborators: [],
            };
            setDemoProjects(prev => [newDemoProject, ...prev]);
            setShowNewModal(false);
            setNewProjectName('');
            setCreating(false);
            navigate(`/editor/${newDemoProject._id}`);
            return;
        }

        try {
            const project = await createProject({
                name: newProjectName || 'Untitled Project',
                bpm: newProjectBpm,
                key: newProjectKey,
            }, token);

            setShowNewModal(false);
            setNewProjectName('');
            navigate(`/editor/${project._id}`);
        } catch (error) {
            console.error('Failed to create project:', error);
            alert('Failed to create project');
        } finally {
            setCreating(false);
        }
    };

    const handleDeleteProject = async (e, projectId) => {
        e.stopPropagation();

        // In demo mode, just remove from local state
        if (isDemo) {
            if (window.confirm('Are you sure you want to delete this project?')) {
                setDemoProjects(prev => prev.filter(p => p._id !== projectId));
            }
            return;
        }

        if (window.confirm('Are you sure you want to delete this project?')) {
            try {
                await deleteProject(projectId, token);
            } catch (error) {
                console.error('Failed to delete project:', error);
                alert('Failed to delete project');
            }
        }
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        });
    };

    return (
        <div className="projects-page">
            <div className="projects-header">
                <div className="header-content">
                    <h1>Your Projects</h1>
                    <p>Manage and organize your music compositions</p>
                </div>
                <Button
                    icon={<Plus size={18} />}
                    onClick={() => setShowNewModal(true)}
                >
                    New Project
                </Button>
            </div>

            {isLoading && !isDemo ? (
                <div className="projects-loading">
                    <div className="loading-spinner" />
                    <span>Loading projects...</span>
                </div>
            ) : displayProjects.length === 0 ? (
                <motion.div
                    className="projects-empty"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    <div className="empty-icon">
                        <FolderOpen size={48} />
                    </div>
                    <h2>No projects yet</h2>
                    <p>Create your first project to start composing</p>
                    <Button
                        icon={<Plus size={18} />}
                        onClick={() => setShowNewModal(true)}
                    >
                        Create Project
                    </Button>
                </motion.div>
            ) : (
                <AnimatePresence>
                    <div className="projects-grid">
                        {displayProjects.map((project, i) => (
                            <motion.div
                                key={project._id}
                                className="project-card"
                                initial={{ opacity: 0, y: 30, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -20, scale: 0.95 }}
                                transition={{
                                    delay: i * 0.08,
                                    duration: 0.4,
                                    type: "spring",
                                    stiffness: 100
                                }}
                                whileHover={{
                                    y: -8,
                                    transition: { duration: 0.25, ease: "easeOut" }
                                }}
                                onClick={() => navigate(`/editor/${project._id}`)}
                            >
                                <div className="project-thumbnail">
                                    <img
                                        src={project.thumbnail || getThumbnail(project.name)}
                                        alt={project.name}
                                        className="thumbnail-image"
                                    />
                                    <div className="thumbnail-overlay">
                                        <motion.div
                                            className="play-button"
                                            whileHover={{ scale: 1.15 }}
                                            whileTap={{ scale: 0.95 }}
                                        >
                                            <Play size={24} fill="currentColor" />
                                        </motion.div>
                                    </div>
                                    <div className="thumbnail-glow"></div>
                                </div>

                                <div className="project-info">
                                    <h3 className="project-name">
                                        <Sparkles size={14} className="sparkle-icon" />
                                        {project.name}
                                    </h3>
                                    <div className="project-meta">
                                        <motion.span
                                            className="meta-item"
                                            whileHover={{ scale: 1.05 }}
                                        >
                                            <Clock size={12} />
                                            {formatDate(project.updatedAt)}
                                        </motion.span>
                                        <motion.span
                                            className="meta-item bpm"
                                            whileHover={{ scale: 1.05 }}
                                        >
                                            {project.bpm} BPM
                                        </motion.span>
                                        <motion.span
                                            className="meta-item key"
                                            whileHover={{ scale: 1.05 }}
                                        >
                                            {project.key} {project.scale}
                                        </motion.span>
                                    </div>
                                    {project.collaborators?.length > 0 && (
                                        <motion.div
                                            className="project-collaborators"
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            transition={{ delay: i * 0.08 + 0.2 }}
                                        >
                                            <Users size={12} />
                                            <span>{project.collaborators.length + 1} collaborators</span>
                                        </motion.div>
                                    )}
                                </div>

                                <div className="project-actions">
                                    <motion.button
                                        className="action-btn delete-btn"
                                        onClick={(e) => handleDeleteProject(e, project._id)}
                                        title="Delete"
                                        whileHover={{ scale: 1.1, rotate: -5 }}
                                        whileTap={{ scale: 0.9 }}
                                    >
                                        <Trash2 size={14} />
                                    </motion.button>
                                </div>

                                <div className="card-shine"></div>
                            </motion.div>
                        ))}
                    </div>
                </AnimatePresence>
            )}

            {/* New Project Modal */}
            <Modal
                isOpen={showNewModal}
                onClose={() => setShowNewModal(false)}
                title="Create New Project"
                size="sm"
            >
                <div className="modal-form">
                    <div className="form-group">
                        <label>Project Name</label>
                        <input
                            type="text"
                            value={newProjectName}
                            onChange={(e) => setNewProjectName(e.target.value)}
                            placeholder="My Awesome Track"
                            autoFocus
                        />
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label>BPM</label>
                            <input
                                type="number"
                                value={newProjectBpm}
                                onChange={(e) => setNewProjectBpm(parseInt(e.target.value))}
                                min={20}
                                max={300}
                            />
                        </div>
                        <div className="form-group">
                            <label>Key</label>
                            <select
                                value={newProjectKey}
                                onChange={(e) => setNewProjectKey(e.target.value)}
                            >
                                {['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].map((key) => (
                                    <option key={key} value={key}>{key}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="modal-footer">
                        <Button variant="secondary" onClick={() => setShowNewModal(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleCreateProject} loading={creating}>
                            Create Project
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}
