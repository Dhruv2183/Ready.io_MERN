import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    Music,
    FolderOpen,
    Plus,
    User,
    LogOut,
    Settings,
    Sparkles,
} from 'lucide-react';
import useUserStore from '../../store/userStore';
import './Header.css';

export default function Header() {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, logout } = useUserStore();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const isEditor = location.pathname.includes('/editor/');

    return (
        <header className={`header ${isEditor ? 'header-compact' : ''}`}>
            <div className="header-left">
                <Link to="/" className="logo">
                    <motion.div
                        className="logo-icon"
                        whileHover={{ rotate: 15 }}
                        transition={{ type: 'spring', stiffness: 300 }}
                    >
                        <Music size={24} />
                    </motion.div>
                    <span className="logo-text">
                        <span className="gradient-text">Synth</span>Collab
                    </span>
                </Link>

                {user && !isEditor && (
                    <nav className="header-nav">
                        <Link
                            to="/projects"
                            className={`nav-link ${location.pathname === '/projects' ? 'active' : ''}`}
                        >
                            <FolderOpen size={18} />
                            Projects
                        </Link>
                    </nav>
                )}
            </div>

            <div className="header-right">
                {user ? (
                    <>
                        {!isEditor && (
                            <motion.button
                                className="new-project-btn"
                                onClick={() => navigate('/projects/new')}
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                            >
                                <Plus size={18} />
                                New Project
                            </motion.button>
                        )}

                        <div className="user-menu">
                            <button className="user-avatar">
                                {user.avatar ? (
                                    <img src={user.avatar} alt={user.username} />
                                ) : (
                                    <User size={20} />
                                )}
                            </button>
                            <div className="user-dropdown">
                                <div className="user-info">
                                    <span className="user-name">{user.username}</span>
                                    <span className="user-email">{user.email}</span>
                                </div>
                                <div className="dropdown-divider" />
                                <button className="dropdown-item" onClick={() => navigate('/settings')}>
                                    <Settings size={16} />
                                    Settings
                                </button>
                                <button className="dropdown-item danger" onClick={handleLogout}>
                                    <LogOut size={16} />
                                    Logout
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="auth-buttons">
                        <Link to="/login" className="login-link">
                            Login
                        </Link>
                        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                            <Link to="/register" className="register-btn">
                                <Sparkles size={16} />
                                Get Started
                            </Link>
                        </motion.div>
                    </div>
                )}
            </div>
        </header>
    );
}
