import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    ChevronLeft,
    Users,
    Settings,
    Save,
    Share2,
} from 'lucide-react';
import useUserStore from '../store/userStore';
import useProjectStore from '../store/projectStore';
import useMidiStore from '../store/midiStore';
import useSocket from '../hooks/useSocket';
import useAudio from '../hooks/useAudio';
import Toolbar from '../components/Editor/Toolbar';
import TrackList from '../components/Editor/TrackList';
import PianoRoll from '../components/Editor/PianoRoll';
import SuggestionPanel from '../components/AI/SuggestionPanel';
import Button from '../components/UI/Button';
import './EditorPage.css';

// Demo project data for testing without backend
const DEMO_PROJECTS_DATA = {
    'demo-project-1': {
        _id: 'demo-project-1',
        name: 'Summer Vibes',
        bpm: 120,
        key: 'C',
        scale: 'Major',
        isPublic: false,
        duration: 16,
        collaborators: [],
        tracks: [
            { _id: 'track-1', name: 'Lead Synth', instrument: 'synth', color: '#6366f1', notes: [] },
            { _id: 'track-2', name: 'Bass', instrument: 'bass', color: '#22c55e', notes: [] },
            { _id: 'track-3', name: 'Drums', instrument: 'drums', color: '#f59e0b', notes: [] },
        ],
    },
    'demo-project-2': {
        _id: 'demo-project-2',
        name: 'Midnight Jazz',
        bpm: 90,
        key: 'A',
        scale: 'Minor',
        isPublic: true,
        duration: 16,
        collaborators: [{ user: { _id: '1', username: 'JazzCat' } }],
        tracks: [
            { _id: 'track-1', name: 'Piano', instrument: 'piano', color: '#8b5cf6', notes: [] },
            { _id: 'track-2', name: 'Double Bass', instrument: 'bass', color: '#06b6d4', notes: [] },
        ],
    },
    'demo-project-3': {
        _id: 'demo-project-3',
        name: 'Electronic Dreams',
        bpm: 140,
        key: 'F#',
        scale: 'Minor',
        isPublic: false,
        duration: 32,
        collaborators: [],
        tracks: [
            { _id: 'track-1', name: 'Lead', instrument: 'synth', color: '#ec4899', notes: [] },
            { _id: 'track-2', name: 'Pad', instrument: 'synth', color: '#14b8a6', notes: [] },
            { _id: 'track-3', name: 'Bass', instrument: 'bass', color: '#f97316', notes: [] },
            { _id: 'track-4', name: 'Drums', instrument: 'drums', color: '#a855f7', notes: [] },
        ],
    },
};

export default function EditorPage() {
    const { projectId } = useParams();
    const navigate = useNavigate();
    const { user, token, isDemo } = useUserStore();
    const { currentProject, fetchProject, isLoading, setCurrentProject } = useProjectStore();
    const { tracks, selectedTrackId, setTracks, selectTrack } = useMidiStore();
    const { initialize } = useAudio();

    const [showAiPanel, setShowAiPanel] = useState(true);
    const [collaborators, setCollaborators] = useState([]);
    const [demoProject, setDemoProject] = useState(null);

    // Use demo project or fetched project
    const displayProject = isDemo ? demoProject : currentProject;

    // Initialize socket connection
    const socket = useSocket(projectId, user);

    // Fetch project data or load demo project
    useEffect(() => {
        if (isDemo && projectId) {
            // Check if it's a known demo project or a dynamically created one
            const knownDemoProject = DEMO_PROJECTS_DATA[projectId];
            if (knownDemoProject) {
                setDemoProject(knownDemoProject);
                setTracks(knownDemoProject.tracks);
                if (knownDemoProject.tracks.length > 0 && !selectedTrackId) {
                    selectTrack(knownDemoProject.tracks[0]._id);
                }
            } else {
                // For dynamically created demo projects
                const dynamicDemoProject = {
                    _id: projectId,
                    name: 'New Project',
                    bpm: 120,
                    key: 'C',
                    scale: 'Major',
                    isPublic: false,
                    duration: 16,
                    collaborators: [],
                    tracks: [
                        { _id: 'track-1', name: 'Track 1', instrument: 'synth', color: '#6366f1', notes: [] },
                    ],
                };
                setDemoProject(dynamicDemoProject);
                setTracks(dynamicDemoProject.tracks);
                selectTrack('track-1');
            }
        } else if (projectId && token) {
            fetchProject(projectId, token).then((project) => {
                if (project?.tracks) {
                    setTracks(project.tracks);
                    if (project.tracks.length > 0 && !selectedTrackId) {
                        selectTrack(project.tracks[0]._id);
                    }
                }
            });
        }
    }, [projectId, token, isDemo, fetchProject, setTracks, selectTrack, selectedTrackId]);

    // Initialize audio on first interaction
    useEffect(() => {
        const handleInteraction = async () => {
            await initialize();
            document.removeEventListener('click', handleInteraction);
            document.removeEventListener('keydown', handleInteraction);
        };

        document.addEventListener('click', handleInteraction);
        document.addEventListener('keydown', handleInteraction);

        return () => {
            document.removeEventListener('click', handleInteraction);
            document.removeEventListener('keydown', handleInteraction);
        };
    }, [initialize]);

    // Handle track selection
    const handleTrackSelect = (trackId) => {
        selectTrack(trackId);
    };

    if (isLoading && !isDemo) {
        return (
            <div className="editor-loading">
                <div className="loading-spinner" />
                <span>Loading project...</span>
            </div>
        );
    }

    if (!displayProject) {
        return (
            <div className="editor-error">
                <h2>Project not found</h2>
                <p>The project you're looking for doesn't exist or you don't have access.</p>
                <Button onClick={() => navigate('/projects')}>
                    Back to Projects
                </Button>
            </div>
        );
    }

    return (
        <div className="editor-page">
            {/* Editor Header */}
            <div className="editor-header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => navigate('/projects')}>
                        <ChevronLeft size={20} />
                    </button>
                    <div className="project-title">
                        <h1>{displayProject.name}</h1>
                        <span className="project-status">
                            {displayProject.isPublic ? 'Public' : 'Private'}
                        </span>
                    </div>
                </div>

                <div className="header-center">
                    {/* Collaborator avatars would go here */}
                    <div className="collaborators">
                        {displayProject.collaborators?.slice(0, 5).map((collab, i) => (
                            <div
                                key={collab.user?._id || i}
                                className="collaborator-avatar"
                                style={{
                                    backgroundImage: collab.user?.avatar ? `url(${collab.user.avatar})` : 'none',
                                }}
                                title={collab.user?.username}
                            >
                                {!collab.user?.avatar && collab.user?.username?.[0]?.toUpperCase()}
                            </div>
                        ))}
                        {displayProject.collaborators?.length > 5 && (
                            <div className="collaborator-more">
                                +{displayProject.collaborators.length - 5}
                            </div>
                        )}
                    </div>
                </div>

                <div className="header-right">
                    <Button
                        variant="secondary"
                        size="sm"
                        icon={<Share2 size={14} />}
                    >
                        Share
                    </Button>
                    <Button
                        variant={showAiPanel ? 'primary' : 'secondary'}
                        size="sm"
                        onClick={() => setShowAiPanel(!showAiPanel)}
                    >
                        AI Assistant
                    </Button>
                </div>
            </div>

            {/* Toolbar */}
            <Toolbar projectId={projectId} />

            {/* Main Editor Area */}
            <div className="editor-main">
                {/* Track List */}
                <TrackList projectId={projectId} onTrackSelect={handleTrackSelect} />

                {/* Piano Roll */}
                <div className="editor-center">
                    {selectedTrackId ? (
                        <PianoRoll
                            trackId={selectedTrackId}
                            bars={displayProject.duration || 16}
                        />
                    ) : (
                        <div className="no-track-selected">
                            <p>Select a track to start editing</p>
                        </div>
                    )}
                </div>

                {/* AI Panel */}
                {showAiPanel && (
                    <motion.div
                        className="ai-panel-wrapper"
                        initial={{ width: 0, opacity: 0 }}
                        animate={{ width: 300, opacity: 1 }}
                        exit={{ width: 0, opacity: 0 }}
                    >
                        <SuggestionPanel trackId={selectedTrackId} projectId={projectId} />
                    </motion.div>
                )}
            </div>
        </div>
    );
}
