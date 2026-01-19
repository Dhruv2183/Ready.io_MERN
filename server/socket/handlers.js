const { RoomManager } = require('../config/socket');
const Track = require('../models/Track');
const Project = require('../models/Project');

const roomManager = new RoomManager();

// Generate random cursor color
const generateColor = () => {
    const colors = [
        '#ef4444', '#f97316', '#eab308', '#22c55e',
        '#14b8a6', '#06b6d4', '#3b82f6', '#8b5cf6',
        '#ec4899', '#f43f5e'
    ];
    return colors[Math.floor(Math.random() * colors.length)];
};

const setupSocketHandlers = (io) => {
    io.on('connection', (socket) => {
        console.log(`🔌 User connected: ${socket.id}`);

        // ===== Room Management =====

        // Join a project room
        socket.on('join-project', async ({ projectId, userId, username }) => {
            try {
                // Leave previous room if any
                const previousRoom = roomManager.getSocketRoom(socket.id);
                if (previousRoom) {
                    socket.leave(previousRoom);
                    roomManager.leaveRoom(socket.id);
                    io.to(previousRoom).emit('user-left', { socketId: socket.id });
                }

                // Join new room
                socket.join(projectId);

                const userInfo = {
                    userId: userId || socket.userId,
                    username: username || socket.username,
                    color: generateColor(),
                    cursor: null
                };

                const users = roomManager.joinRoom(socket.id, projectId, userInfo);

                // Notify others in the room
                socket.to(projectId).emit('user-joined', {
                    socketId: socket.id,
                    ...userInfo
                });

                // Send current users to the joining user
                socket.emit('room-users', users);

                console.log(`📁 User ${username} joined project ${projectId}`);
            } catch (error) {
                console.error('Join project error:', error);
                socket.emit('error', { message: 'Failed to join project' });
            }
        });

        // Leave project room
        socket.on('leave-project', () => {
            const projectId = roomManager.leaveRoom(socket.id);
            if (projectId) {
                socket.leave(projectId);
                io.to(projectId).emit('user-left', { socketId: socket.id });
            }
        });

        // ===== Note Operations =====

        // Add note
        socket.on('note-add', async ({ trackId, note }) => {
            try {
                const projectId = roomManager.getSocketRoom(socket.id);
                if (!projectId) return;

                // Save to database
                await Track.findByIdAndUpdate(trackId, {
                    $push: { notes: note }
                });

                // Broadcast to others in the room
                socket.to(projectId).emit('note-added', {
                    trackId,
                    note,
                    by: socket.id
                });
            } catch (error) {
                console.error('Note add error:', error);
            }
        });

        // Update note
        socket.on('note-update', async ({ trackId, noteId, updates }) => {
            try {
                const projectId = roomManager.getSocketRoom(socket.id);
                if (!projectId) return;

                // Update in database
                const track = await Track.findById(trackId);
                if (track) {
                    const noteIndex = track.notes.findIndex(n => n.id === noteId);
                    if (noteIndex !== -1) {
                        Object.assign(track.notes[noteIndex], updates);
                        await track.save();
                    }
                }

                // Broadcast to others
                socket.to(projectId).emit('note-updated', {
                    trackId,
                    noteId,
                    updates,
                    by: socket.id
                });
            } catch (error) {
                console.error('Note update error:', error);
            }
        });

        // Delete note
        socket.on('note-delete', async ({ trackId, noteId }) => {
            try {
                const projectId = roomManager.getSocketRoom(socket.id);
                if (!projectId) return;

                // Remove from database
                await Track.findByIdAndUpdate(trackId, {
                    $pull: { notes: { id: noteId } }
                });

                // Broadcast to others
                socket.to(projectId).emit('note-deleted', {
                    trackId,
                    noteId,
                    by: socket.id
                });
            } catch (error) {
                console.error('Note delete error:', error);
            }
        });

        // Batch notes update
        socket.on('notes-batch-update', async ({ trackId, notes }) => {
            try {
                const projectId = roomManager.getSocketRoom(socket.id);
                if (!projectId) return;

                await Track.findByIdAndUpdate(trackId, { notes });

                socket.to(projectId).emit('notes-batch-updated', {
                    trackId,
                    notes,
                    by: socket.id
                });
            } catch (error) {
                console.error('Batch update error:', error);
            }
        });

        // ===== Track Operations =====

        // Track update
        socket.on('track-update', async ({ trackId, updates }) => {
            try {
                const projectId = roomManager.getSocketRoom(socket.id);
                if (!projectId) return;

                await Track.findByIdAndUpdate(trackId, updates);

                socket.to(projectId).emit('track-updated', {
                    trackId,
                    updates,
                    by: socket.id
                });
            } catch (error) {
                console.error('Track update error:', error);
            }
        });

        // Track added
        socket.on('track-add', ({ track }) => {
            const projectId = roomManager.getSocketRoom(socket.id);
            if (projectId) {
                socket.to(projectId).emit('track-added', {
                    track,
                    by: socket.id
                });
            }
        });

        // Track deleted
        socket.on('track-delete', ({ trackId }) => {
            const projectId = roomManager.getSocketRoom(socket.id);
            if (projectId) {
                socket.to(projectId).emit('track-deleted', {
                    trackId,
                    by: socket.id
                });
            }
        });

        // ===== Project Operations =====

        // Project settings update
        socket.on('project-update', async ({ updates }) => {
            try {
                const projectId = roomManager.getSocketRoom(socket.id);
                if (!projectId) return;

                await Project.findByIdAndUpdate(projectId, updates);

                socket.to(projectId).emit('project-updated', {
                    updates,
                    by: socket.id
                });
            } catch (error) {
                console.error('Project update error:', error);
            }
        });

        // ===== Cursor & Presence =====

        // Cursor movement
        socket.on('cursor-move', ({ position }) => {
            const projectId = roomManager.getSocketRoom(socket.id);
            if (projectId) {
                roomManager.updateUser(socket.id, { cursor: position });
                socket.to(projectId).emit('cursor-moved', {
                    socketId: socket.id,
                    position
                });
            }
        });

        // Selection change
        socket.on('selection-change', ({ selection }) => {
            const projectId = roomManager.getSocketRoom(socket.id);
            if (projectId) {
                socket.to(projectId).emit('selection-changed', {
                    socketId: socket.id,
                    selection
                });
            }
        });

        // ===== Playback Sync =====

        // Play/Pause sync
        socket.on('playback-sync', ({ action, position }) => {
            const projectId = roomManager.getSocketRoom(socket.id);
            if (projectId) {
                socket.to(projectId).emit('playback-synced', {
                    action,
                    position,
                    by: socket.id
                });
            }
        });

        // ===== Chat =====

        socket.on('chat-message', ({ message }) => {
            const projectId = roomManager.getSocketRoom(socket.id);
            if (projectId) {
                const users = roomManager.getRoomUsers(projectId);
                const user = users.find(u => u.socketId === socket.id);

                io.to(projectId).emit('chat-message', {
                    id: Date.now(),
                    message,
                    userId: user?.userId,
                    username: user?.username || 'Anonymous',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // ===== Disconnect =====

        socket.on('disconnect', () => {
            const projectId = roomManager.leaveRoom(socket.id);
            if (projectId) {
                io.to(projectId).emit('user-left', { socketId: socket.id });
            }
            console.log(`🔌 User disconnected: ${socket.id}`);
        });
    });
};

module.exports = setupSocketHandlers;
