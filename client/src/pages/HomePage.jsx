import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    Music,
    Users,
    Sparkles,
    Layers,
    Zap,
    Globe,
    ArrowRight,
} from 'lucide-react';
import useUserStore from '../store/userStore';
import './HomePage.css';

const features = [
    {
        icon: <Music size={24} />,
        title: 'Multi-Track MIDI Editor',
        description: 'Professional piano roll interface with real-time audio playback powered by Tone.js.',
    },
    {
        icon: <Users size={24} />,
        title: 'Real-Time Collaboration',
        description: 'Work together with your team in real-time. See cursors, edits, and chat live.',
    },
    {
        icon: <Sparkles size={24} />,
        title: 'AI Harmonization',
        description: 'Get intelligent harmony suggestions, chord progressions, and melody variations from Claude AI.',
    },
    {
        icon: <Layers size={24} />,
        title: 'Version Control',
        description: 'Track every change with automatic versioning. Restore any previous state instantly.',
    },
    {
        icon: <Zap size={24} />,
        title: 'High-Quality Export',
        description: 'Export your compositions as MIDI, WAV, or MP3 files with professional quality.',
    },
    {
        icon: <Globe size={24} />,
        title: 'Cloud Storage',
        description: 'Access your projects from anywhere. All data synced securely with MongoDB.',
    },
];

export default function HomePage() {
    const { user } = useUserStore();

    return (
        <div className="home-page">
            {/* Hero Section */}
            <section className="hero">
                <motion.div
                    className="hero-content"
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                >
                    <motion.div
                        className="hero-badge"
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.2 }}
                    >
                        <Sparkles size={14} />
                        <span>Powered by AI</span>
                    </motion.div>

                    <h1 className="hero-title">
                        Create Music
                        <span className="gradient-text"> Together</span>
                    </h1>

                    <p className="hero-subtitle">
                        The collaborative MIDI composition platform with AI-powered harmonization.
                        Compose, collaborate, and create beautiful music in real-time.
                    </p>

                    <div className="hero-actions">
                        {user ? (
                            <Link to="/projects" className="hero-btn primary">
                                Go to Projects
                                <ArrowRight size={18} />
                            </Link>
                        ) : (
                            <>
                                <Link to="/register" className="hero-btn primary">
                                    Get Started Free
                                    <ArrowRight size={18} />
                                </Link>
                                <Link to="/login" className="hero-btn secondary">
                                    Sign In
                                </Link>
                            </>
                        )}
                    </div>
                </motion.div>

                {/* Hero Visual */}
                <motion.div
                    className="hero-visual"
                    initial={{ opacity: 0, x: 50 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.8, delay: 0.3 }}
                >
                    <div className="editor-preview">
                        <div className="preview-header">
                            <div className="preview-dots">
                                <span />
                                <span />
                                <span />
                            </div>
                            <span className="preview-title">SynthCollab Editor</span>
                        </div>
                        <div className="preview-content">
                            <div className="preview-tracks">
                                {['Melody', 'Harmony', 'Bass'].map((name, i) => (
                                    <div key={name} className="preview-track">
                                        <span className="track-name">{name}</span>
                                        <div className="track-notes">
                                            {[...Array(8)].map((_, j) => (
                                                <motion.div
                                                    key={j}
                                                    className="note-block"
                                                    style={{
                                                        left: `${j * 12 + Math.random() * 4}%`,
                                                        width: `${8 + Math.random() * 8}%`,
                                                        opacity: 0.5 + Math.random() * 0.5,
                                                    }}
                                                    animate={{
                                                        opacity: [0.5, 1, 0.5],
                                                    }}
                                                    transition={{
                                                        duration: 2,
                                                        repeat: Infinity,
                                                        delay: j * 0.1 + i * 0.2,
                                                    }}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </motion.div>
            </section>

            {/* Features Section */}
            <section className="features">
                <motion.h2
                    className="section-title"
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                >
                    Everything you need to create
                </motion.h2>

                <div className="features-grid">
                    {features.map((feature, i) => (
                        <motion.div
                            key={feature.title}
                            className="feature-card"
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: i * 0.1 }}
                        >
                            <div className="feature-icon">{feature.icon}</div>
                            <h3>{feature.title}</h3>
                            <p>{feature.description}</p>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* CTA Section */}
            <section className="cta">
                <motion.div
                    className="cta-content"
                    initial={{ opacity: 0, scale: 0.95 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                >
                    <h2>Ready to start composing?</h2>
                    <p>Join thousands of musicians creating together with AI assistance.</p>
                    {!user && (
                        <Link to="/register" className="cta-btn">
                            <Sparkles size={18} />
                            Create Free Account
                        </Link>
                    )}
                </motion.div>
            </section>
        </div>
    );
}
