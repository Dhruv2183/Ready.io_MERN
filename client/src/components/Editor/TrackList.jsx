import React from 'react';
import { motion, Reorder } from 'framer-motion';
import {
    Volume2,
    VolumeX,
    Headphones,
    Trash2,
    Music2,
    MoreVertical,
    GripVertical,
} from 'lucide-react';
import useMidiStore from '../../store/midiStore';
import socketService from '../../services/socket';
import './TrackList.css';

const INSTRUMENTS = [
    { id: 'synth', name: 'Synth', icon: '🎹' },
    { id: 'piano', name: 'Piano', icon: '🎹' },
    { id: 'bass', name: 'Bass', icon: '🎸' },
    { id: 'strings', name: 'Strings', icon: '🎻' },
    { id: 'pad', name: 'Pad', icon: '🌊' },
    { id: 'lead', name: 'Lead', icon: '⚡' },
    { id: 'pluck', name: 'Pluck', icon: '✨' },
];

const COLORS = [
    '#6366f1', '#8b5cf6', '#a855f7', '#ec4899',
    '#f43f5e', '#ef4444', '#f97316', '#eab308',
    '#22c55e', '#14b8a6', '#06b6d4', '#3b82f6',
];

export default function TrackList({ projectId, onTrackSelect }) {
    const { tracks, selectedTrackId, selectTrack, updateTrack, deleteTrack, setTracks } = useMidiStore();

    const handleTrackClick = (trackId) => {
        selectTrack(trackId);
        onTrackSelect?.(trackId);
    };

    const handleMuteToggle = (e, trackId) => {
        e.stopPropagation();
        const track = tracks.find((t) => t._id === trackId);
        if (track) {
            const updates = { muted: !track.muted };
            updateTrack(trackId, updates);
            socketService.emitTrackUpdate(trackId, updates);
        }
    };

    const handleSoloToggle = (e, trackId) => {
        e.stopPropagation();
        const track = tracks.find((t) => t._id === trackId);
        if (track) {
            const updates = { solo: !track.solo };
            updateTrack(trackId, updates);
            socketService.emitTrackUpdate(trackId, updates);
        }
    };

    const handleVolumeChange = (trackId, volume) => {
        const updates = { volume: parseFloat(volume) };
        updateTrack(trackId, updates);
        socketService.emitTrackUpdate(trackId, updates);
    };

    const handleInstrumentChange = (trackId, instrument) => {
        const updates = { instrument };
        updateTrack(trackId, updates);
        socketService.emitTrackUpdate(trackId, updates);
    };

    const handleColorChange = (trackId, color) => {
        const updates = { color };
        updateTrack(trackId, updates);
        socketService.emitTrackUpdate(trackId, updates);
    };

    const handleDeleteTrack = (e, trackId) => {
        e.stopPropagation();
        if (window.confirm('Delete this track?')) {
            deleteTrack(trackId);
            socketService.emitTrackDelete(trackId);
        }
    };

    const handleReorder = (newOrder) => {
        setTracks(newOrder);
        // Update order in database
        newOrder.forEach((track, index) => {
            if (track.order !== index) {
                const updates = { order: index };
                updateTrack(track._id, updates);
                socketService.emitTrackUpdate(track._id, updates);
            }
        });
    };

    return (
        <div className="track-list">
            <div className="track-list-header">
                <h3>Tracks</h3>
                <span className="track-count">{tracks.length}</span>
            </div>

            <Reorder.Group
                axis="y"
                values={tracks}
                onReorder={handleReorder}
                className="track-items"
            >
                {tracks.map((track) => (
                    <Reorder.Item
                        key={track._id}
                        value={track}
                        className={`track-item ${selectedTrackId === track._id ? 'selected' : ''} ${track.muted ? 'muted' : ''}`}
                        onClick={() => handleTrackClick(track._id)}
                    >
                        <div className="track-drag-handle">
                            <GripVertical size={14} />
                        </div>

                        <div
                            className="track-color"
                            style={{ backgroundColor: track.color }}
                        />

                        <div className="track-info">
                            <span className="track-name">{track.name}</span>
                            <span className="track-instrument">
                                {INSTRUMENTS.find((i) => i.id === track.instrument)?.icon}{' '}
                                {track.instrument}
                            </span>
                        </div>

                        <div className="track-controls">
                            <button
                                className={`track-btn ${track.muted ? 'active' : ''}`}
                                onClick={(e) => handleMuteToggle(e, track._id)}
                                title="Mute"
                            >
                                {track.muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                            </button>

                            <button
                                className={`track-btn ${track.solo ? 'active solo' : ''}`}
                                onClick={(e) => handleSoloToggle(e, track._id)}
                                title="Solo"
                            >
                                <Headphones size={14} />
                            </button>

                            <input
                                type="range"
                                className="track-volume"
                                min="0"
                                max="1"
                                step="0.01"
                                value={track.volume}
                                onChange={(e) => handleVolumeChange(track._id, e.target.value)}
                                onClick={(e) => e.stopPropagation()}
                            />

                            <button
                                className="track-btn danger"
                                onClick={(e) => handleDeleteTrack(e, track._id)}
                                title="Delete"
                            >
                                <Trash2 size={14} />
                            </button>
                        </div>

                        {track.isAiSuggestion && (
                            <span className="ai-badge">AI</span>
                        )}
                    </Reorder.Item>
                ))}
            </Reorder.Group>

            {tracks.length === 0 && (
                <div className="track-list-empty">
                    <Music2 size={32} />
                    <p>No tracks yet</p>
                    <span>Add a track to start composing</span>
                </div>
            )}
        </div>
    );
}
