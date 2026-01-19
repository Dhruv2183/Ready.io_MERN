import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, ArrowRight, AlertCircle, Play } from 'lucide-react';
import useUserStore from '../store/userStore';
import Button from '../components/UI/Button';
import './AuthPages.css';

export default function LoginPage() {
    const navigate = useNavigate();
    const { login, loginAsDemo, isLoading, error, clearError } = useUserStore();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        clearError();

        try {
            await login(email, password);
            navigate('/projects');
        } catch (err) {
            // Error is already set in store
        }
    };

    const handleDemoLogin = () => {
        loginAsDemo();
        navigate('/projects');
    };

    return (
        <div className="auth-page">
            <motion.div
                className="auth-card"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
            >
                <div className="auth-header">
                    <h1>Welcome back</h1>
                    <p>Sign in to continue creating music</p>
                </div>

                {error && (
                    <motion.div
                        className="auth-error"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                    >
                        <AlertCircle size={16} />
                        <span>{error}</span>
                    </motion.div>
                )}

                <form onSubmit={handleSubmit} className="auth-form">
                    <div className="form-group">
                        <label htmlFor="email">Email</label>
                        <div className="input-wrapper">
                            <Mail size={18} className="input-icon" />
                            <input
                                type="email"
                                id="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Enter your email"
                                required
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="password">Password</label>
                        <div className="input-wrapper">
                            <Lock size={18} className="input-icon" />
                            <input
                                type="password"
                                id="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter your password"
                                required
                            />
                        </div>
                    </div>

                    <Button
                        type="submit"
                        fullWidth
                        loading={isLoading}
                        icon={<ArrowRight size={18} />}
                        iconPosition="right"
                    >
                        Sign In
                    </Button>
                </form>

                <div className="demo-divider">
                    <span>or</span>
                </div>

                <Button
                    type="button"
                    variant="secondary"
                    fullWidth
                    onClick={handleDemoLogin}
                    icon={<Play size={18} />}
                >
                    Try Demo (No Login Required)
                </Button>

                <div className="auth-footer">
                    <span>Don't have an account?</span>
                    <Link to="/register">Create one</Link>
                </div>
            </motion.div>
        </div>
    );
}

