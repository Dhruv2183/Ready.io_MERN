import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
    Play,
    Pause,
    Square,
    SkipBack,
    Plus,
    Download,
    Settings,
    Users,
    ChevronDown,
} from 'lucide-react';
import useMidiStore from '../../store/midiStore';
import useProjectStore from '../../store/projectStore';
import useAudio from '../../hooks/useAudio';
import { tracksAPI, exportAPI } from '../../services/api';
import socketService from '../../services/socket';
import Button from '../UI/Button';
import Modal from '../UI/Modal';
import './Toolbar.css';

const INSTRUMENTS = [
    { id: 'synth', name: 'Synth' },
    { id: 'piano', name: 'Piano' },
    { id: 'bass', name: 'Bass' },
    { id: 'strings', name: 'Strings' },
    { id: 'pad', name: 'Pad' },
    { id: 'lead', name: 'Lead' },
    { id: 'pluck', name: 'Pluck' },
];

export default function Toolbar({ projectId }) {
    const [showNewTrack, setShowNewTrack] = useState(false);
    const [showExport, setShowExport] = useState(false);
    const [newTrackName, setNewTrackName] = useState('');
    const [newTrackInstrument, setNewTrackInstrument] = useState('synth');
    const [exporting, setExporting] = useState(false);

    const { isPlaying, currentTime, bpm, addTrack, tracks } = useMidiStore();
    const { currentProject, updateProject } = useProjectStore();
    const { play, pause, stop, toggle, updateBpm } = useAudio();

    const formatTime = (ticks) => {
        const ticksPerBeat = 480;
        const beats = Math.floor(ticks / ticksPerBeat);
        const bars = Math.floor(beats / 4) + 1;
        const beat = (beats % 4) + 1;
        return `${bars}:${beat}`;
    };

    const handleAddTrack = async () => {
        try {
            const response = await tracksAPI.create({
                projectId,
                name: newTrackName || `Track ${tracks.length + 1}`,
                instrument: newTrackInstrument,
            });

            addTrack(response.data);
            socketService.emitTrackAdd(response.data);
            setShowNewTrack(false);
            setNewTrackName('');
            setNewTrackInstrument('synth');
        } catch (error) {
            console.error('Failed to create track:', error);
            alert('Failed to create track');
        }
    };

    const handleExport = async (format) => {
        setExporting(true);
        try {
            let response;
            if (format === 'midi') {
                response = await exportAPI.toMidi(projectId);
            } else if (format === 'wav') {
                response = await exportAPI.toWav(projectId);
            } else {
                response = await exportAPI.toMp3(projectId);
            }

            // Download file
            const downloadUrl = exportAPI.download(response.data.filename);
            const a = document.createElement('a');
            a.href = downloadUrl;
            a.download = response.data.filename;
            a.click();

            setShowExport(false);
        } catch (error) {
            console.error('Export failed:', error);
            alert('Export failed');
        } finally {
            setExporting(false);
        }
    };

    const handleBpmChange = (e) => {
        const newBpm = parseInt(e.target.value);
        updateBpm(newBpm);
        socketService.emitProjectUpdate({ bpm: newBpm });
    };

    return (
        <>
            <div className="toolbar">
                {/* Transport Controls */}
                <div className="toolbar-section transport">
                    <button className="transport-btn" onClick={stop} title="Stop">
                        <Square size={16} />
                    </button>
                    <button className="transport-btn" onClick={() => stop()} title="Rewind">
                        <SkipBack size={16} />
                    </button>
                    <motion.button
                        className={`transport-btn play ${isPlaying ? 'active' : ''}`}
                        onClick={toggle}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        title={isPlaying ? 'Pause' : 'Play'}
                    >
                        {isPlaying ? <Pause size={20} /> : <Play size={20} />}
                    </motion.button>
                </div>

                {/* Time Display */}
                <div className="toolbar-section time-display">
                    <span className="time-value">{formatTime(currentTime)}</span>
                    <span className="time-label">BAR:BEAT</span>
                </div>

                {/* BPM Control */}
                <div className="toolbar-section bpm-control">
                    <input
                        type="number"
                        className="bpm-input"
                        value={bpm}
                        onChange={handleBpmChange}
                        min={20}
                        max={300}
                    />
                    <span className="bpm-label">BPM</span>
                </div>

                {/* Project Info */}
                <div className="toolbar-section project-info">
                    <span className="project-key">
                        {currentProject?.key || 'C'} {currentProject?.scale || 'major'}
                    </span>
                    <span className="project-time-sig">
                        {currentProject?.timeSignature?.numerator || 4}/
                        {currentProject?.timeSignature?.denominator || 4}
                    </span>
                </div>

                {/* Spacer */}
                <div className="toolbar-spacer" />

                {/* Actions */}
                <div className="toolbar-section actions">
                    <Button
                        variant="secondary"
                        size="sm"
                        icon={<Plus size={14} />}
                        onClick={() => setShowNewTrack(true)}
                    >
                        Add Track
                    </Button>
                    <Button
                        variant="secondary"
                        size="sm"
                        icon={<Download size={14} />}
                        onClick={() => setShowExport(true)}
                    >
                        Export
                    </Button>
                </div>
            </div>

            {/* New Track Modal */}
            <Modal
                isOpen={showNewTrack}
                onClose={() => setShowNewTrack(false)}
                title="Add New Track"
                size="sm"
            >
                <div className="modal-form">
                    <div className="form-group">
                        <label>Track Name</label>
                        <input
                            type="text"
                            value={newTrackName}
                            onChange={(e) => setNewTrackName(e.target.value)}
                            placeholder={`Track ${tracks.length + 1}`}
                        />
                    </div>
                    <div className="form-group">
                        <label>Instrument</label>
                        <select
                            value={newTrackInstrument}
                            onChange={(e) => setNewTrackInstrument(e.target.value)}
                        >
                            {INSTRUMENTS.map((inst) => (
                                <option key={inst.id} value={inst.id}>
                                    {inst.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="modal-footer">
                        <Button variant="secondary" onClick={() => setShowNewTrack(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleAddTrack}>Create Track</Button>
                    </div>
                </div>
            </Modal>

            {/* Export Modal */}
            <Modal
                isOpen={showExport}
                onClose={() => setShowExport(false)}
                title="Export Project"
                size="sm"
            >
                <div className="export-options">
                    <button
                        className="export-option"
                        onClick={() => handleExport('midi')}
                        disabled={exporting}
                    >
                        <span className="export-format">MIDI</span>
                        <span className="export-desc">Standard MIDI file format</span>
                    </button>
                    <button
                        className="export-option"
                        onClick={() => handleExport('wav')}
                        disabled={exporting}
                    >
                        <span className="export-format">WAV</span>
                        <span className="export-desc">Uncompressed audio</span>
                    </button>
                    <button
                        className="export-option"
                        onClick={() => handleExport('mp3')}
                        disabled={exporting}
                    >
                        <span className="export-format">MP3</span>
                        <span className="export-desc">Compressed audio</span>
                    </button>
                </div>
                {exporting && (
                    <div className="export-progress">
                        <div className="progress-spinner" />
                        <span>Exporting...</span>
                    </div>
                )}
            </Modal>
        </>
    );
}
