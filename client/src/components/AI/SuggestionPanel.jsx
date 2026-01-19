import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Sparkles,
    Music,
    Layers,
    Wand2,
    Play,
    Plus,
    ChevronDown,
    Loader2,
    CheckCircle2,
    Info,
} from 'lucide-react';
import { aiAPI, tracksAPI } from '../../services/api';
import useMidiStore from '../../store/midiStore';
import useProjectStore from '../../store/projectStore';
import useAudio from '../../hooks/useAudio';
import Button from '../UI/Button';
import './SuggestionPanel.css';

const MOODS = [
    { id: 'happy', name: 'Happy', emoji: '😊' },
    { id: 'sad', name: 'Sad', emoji: '😢' },
    { id: 'epic', name: 'Epic', emoji: '🔥' },
    { id: 'chill', name: 'Chill', emoji: '😌' },
    { id: 'dark', name: 'Dark', emoji: '🌙' },
    { id: 'uplifting', name: 'Uplifting', emoji: '✨' },
];

const VARIATION_STYLES = [
    { id: 'similar', name: 'Similar', desc: 'Keep the essence' },
    { id: 'embellished', name: 'Embellished', desc: 'Add ornaments' },
    { id: 'simplified', name: 'Simplified', desc: 'Reduce complexity' },
    { id: 'inverted', name: 'Inverted', desc: 'Flip the melody' },
];

export default function SuggestionPanel({ trackId, projectId }) {
    const [activeTab, setActiveTab] = useState('harmony');
    const [loading, setLoading] = useState(false);
    const [suggestion, setSuggestion] = useState(null);
    const [selectedMood, setSelectedMood] = useState('happy');
    const [bars, setBars] = useState(4);
    const [variationStyle, setVariationStyle] = useState('similar');

    const { tracks, addTrack } = useMidiStore();
    const { currentProject } = useProjectStore();
    const { playNote } = useAudio();

    const track = tracks.find((t) => t._id === trackId);

    const handleHarmonize = async () => {
        if (!track || track.notes.length === 0) {
            alert('Add some notes first to get harmony suggestions!');
            return;
        }

        setLoading(true);
        setSuggestion(null);

        try {
            const response = await aiAPI.harmonize(trackId, projectId);
            setSuggestion({
                type: 'harmony',
                data: response.data,
            });
        } catch (error) {
            console.error('Harmonize error:', error);
            alert('Failed to get harmony suggestions');
        } finally {
            setLoading(false);
        }
    };

    const handleChordSuggestion = async () => {
        setLoading(true);
        setSuggestion(null);

        try {
            const response = await aiAPI.suggestChords({
                projectId,
                key: currentProject?.key || 'C',
                scale: currentProject?.scale || 'major',
                mood: selectedMood,
                bars,
            });
            setSuggestion({
                type: 'chords',
                data: response.data,
            });
        } catch (error) {
            console.error('Chord suggestion error:', error);
            alert('Failed to get chord suggestions');
        } finally {
            setLoading(false);
        }
    };

    const handleMelodyVariation = async () => {
        if (!track || track.notes.length === 0) {
            alert('Add some notes first to get melody variations!');
            return;
        }

        setLoading(true);
        setSuggestion(null);

        try {
            const response = await aiAPI.suggestMelody(trackId, variationStyle);
            setSuggestion({
                type: 'melody',
                data: response.data,
            });
        } catch (error) {
            console.error('Melody variation error:', error);
            alert('Failed to get melody variations');
        } finally {
            setLoading(false);
        }
    };

    const handlePreview = () => {
        if (!suggestion?.data?.suggestedNotes) return;

        suggestion.data.suggestedNotes.forEach((note, i) => {
            setTimeout(() => {
                playNote(trackId, note.pitch, note.velocity, 0.3, track?.instrument);
            }, i * 200);
        });
    };

    const handleApply = async (createNewTrack = false) => {
        if (!suggestion?.data) return;

        const notes = suggestion.data.suggestedNotes || suggestion.data.variationNotes;
        if (!notes?.length) return;

        try {
            const response = await aiAPI.applySuggestion({
                trackId,
                projectId,
                notes,
                createNewTrack,
                trackName: createNewTrack ? `AI ${suggestion.type}` : undefined,
            });

            if (createNewTrack && response.data) {
                addTrack(response.data);
            }

            setSuggestion(null);
        } catch (error) {
            console.error('Apply suggestion error:', error);
            alert('Failed to apply suggestion');
        }
    };

    return (
        <div className="suggestion-panel">
            <div className="panel-header">
                <div className="panel-title">
                    <Sparkles size={18} />
                    <h3>AI Assistant</h3>
                </div>
            </div>

            <div className="panel-tabs">
                <button
                    className={`panel-tab ${activeTab === 'harmony' ? 'active' : ''}`}
                    onClick={() => setActiveTab('harmony')}
                >
                    <Layers size={14} />
                    Harmony
                </button>
                <button
                    className={`panel-tab ${activeTab === 'chords' ? 'active' : ''}`}
                    onClick={() => setActiveTab('chords')}
                >
                    <Music size={14} />
                    Chords
                </button>
                <button
                    className={`panel-tab ${activeTab === 'melody' ? 'active' : ''}`}
                    onClick={() => setActiveTab('melody')}
                >
                    <Wand2 size={14} />
                    Melody
                </button>
            </div>

            <div className="panel-content">
                <AnimatePresence mode="wait">
                    {activeTab === 'harmony' && (
                        <motion.div
                            key="harmony"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="tab-content"
                        >
                            <p className="tab-description">
                                Generate harmonies that complement your melody based on music theory.
                            </p>
                            <Button
                                onClick={handleHarmonize}
                                loading={loading}
                                fullWidth
                                icon={<Sparkles size={16} />}
                            >
                                Generate Harmony
                            </Button>
                        </motion.div>
                    )}

                    {activeTab === 'chords' && (
                        <motion.div
                            key="chords"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="tab-content"
                        >
                            <p className="tab-description">
                                Get chord progression suggestions based on mood and style.
                            </p>

                            <div className="form-group">
                                <label>Mood</label>
                                <div className="mood-grid">
                                    {MOODS.map((mood) => (
                                        <button
                                            key={mood.id}
                                            className={`mood-btn ${selectedMood === mood.id ? 'active' : ''}`}
                                            onClick={() => setSelectedMood(mood.id)}
                                        >
                                            <span className="mood-emoji">{mood.emoji}</span>
                                            <span className="mood-name">{mood.name}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="form-group">
                                <label>Bars</label>
                                <select
                                    value={bars}
                                    onChange={(e) => setBars(parseInt(e.target.value))}
                                    className="form-select"
                                >
                                    {[2, 4, 8, 16].map((n) => (
                                        <option key={n} value={n}>{n} bars</option>
                                    ))}
                                </select>
                            </div>

                            <Button
                                onClick={handleChordSuggestion}
                                loading={loading}
                                fullWidth
                                icon={<Music size={16} />}
                            >
                                Suggest Chords
                            </Button>
                        </motion.div>
                    )}

                    {activeTab === 'melody' && (
                        <motion.div
                            key="melody"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="tab-content"
                        >
                            <p className="tab-description">
                                Create variations of your melody using different techniques.
                            </p>

                            <div className="form-group">
                                <label>Variation Style</label>
                                <div className="style-list">
                                    {VARIATION_STYLES.map((style) => (
                                        <button
                                            key={style.id}
                                            className={`style-btn ${variationStyle === style.id ? 'active' : ''}`}
                                            onClick={() => setVariationStyle(style.id)}
                                        >
                                            <span className="style-name">{style.name}</span>
                                            <span className="style-desc">{style.desc}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <Button
                                onClick={handleMelodyVariation}
                                loading={loading}
                                fullWidth
                                icon={<Wand2 size={16} />}
                            >
                                Generate Variation
                            </Button>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Suggestion Result */}
                <AnimatePresence>
                    {suggestion && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="suggestion-result"
                        >
                            <div className="result-header">
                                <CheckCircle2 size={16} className="success-icon" />
                                <span>Suggestion Ready</span>
                            </div>

                            {suggestion.data.analysis && (
                                <p className="result-analysis">{suggestion.data.analysis}</p>
                            )}

                            {suggestion.data.explanation && (
                                <p className="result-explanation">{suggestion.data.explanation}</p>
                            )}

                            {suggestion.data.chordProgression && (
                                <div className="chord-progression">
                                    {suggestion.data.chordProgression.map((chord, i) => (
                                        <span key={i} className="chord-badge">{chord}</span>
                                    ))}
                                </div>
                            )}

                            <div className="result-actions">
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    icon={<Play size={14} />}
                                    onClick={handlePreview}
                                >
                                    Preview
                                </Button>
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    icon={<Plus size={14} />}
                                    onClick={() => handleApply(true)}
                                >
                                    New Track
                                </Button>
                                <Button
                                    size="sm"
                                    onClick={() => handleApply(false)}
                                >
                                    Apply
                                </Button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            <div className="panel-footer">
                <Info size={12} />
                <span>Powered by Claude AI</span>
            </div>
        </div>
    );
}
