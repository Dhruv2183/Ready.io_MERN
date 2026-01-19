const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const config = require('./config/env');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const setupSocketHandlers = require('./socket/handlers');

// Route imports
const authRoutes = require('./routes/auth');
const projectRoutes = require('./routes/projects');
const trackRoutes = require('./routes/tracks');
const aiRoutes = require('./routes/ai');
const exportRoutes = require('./routes/export');

// Initialize express app
const app = express();

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.io
const io = new Server(server, {
    cors: {
        origin: config.clientUrl,
        methods: ['GET', 'POST'],
        credentials: true
    }
});

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors({
    origin: config.clientUrl,
    credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tracks', trackRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/export', exportRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: 'SynthCollab API is running',
        version: '1.0.0',
        timestamp: new Date().toISOString()
    });
});

// Setup Socket.io handlers
setupSocketHandlers(io);

// Error handling
app.use(notFound);
app.use(errorHandler);

// Start server
const PORT = config.port;
server.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════════════════╗
║                                                       ║
║   🎵 SynthCollab Server Running                       ║
║                                                       ║
║   Environment: ${config.nodeEnv.padEnd(37)}║
║   Port: ${String(PORT).padEnd(44)}║
║   API: http://localhost:${PORT}/api`.padEnd(56) + `║
║                                                       ║
╚═══════════════════════════════════════════════════════╝
  `);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
    console.error('Unhandled Rejection:', err);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
    process.exit(1);
});

module.exports = { app, server, io };
