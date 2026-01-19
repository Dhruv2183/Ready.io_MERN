import { io } from 'socket.io-client';

const SOCKET_URL = 'http://localhost:5000';

class SocketService {
    constructor() {
        this.socket = null;
        this.listeners = new Map();
    }

    // Connect to server
    connect(authData = {}) {
        if (this.socket?.connected) {
            return this.socket;
        }

        this.socket = io(SOCKET_URL, {
            auth: authData,
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 1000,
        });

        this.socket.on('connect', () => {
            console.log('🔌 Socket connected:', this.socket.id);
        });

        this.socket.on('disconnect', (reason) => {
            console.log('🔌 Socket disconnected:', reason);
        });

        this.socket.on('connect_error', (error) => {
            console.error('🔌 Socket connection error:', error);
        });

        return this.socket;
    }

    // Disconnect from server
    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
    }

    // Get socket instance
    getSocket() {
        return this.socket;
    }

    // Join a project room
    joinProject(projectId, userId, username) {
        if (this.socket) {
            this.socket.emit('join-project', { projectId, userId, username });
        }
    }

    // Leave project room
    leaveProject() {
        if (this.socket) {
            this.socket.emit('leave-project');
        }
    }

    // ===== Note Operations =====

    emitNoteAdd(trackId, note) {
        this.socket?.emit('note-add', { trackId, note });
    }

    emitNoteUpdate(trackId, noteId, updates) {
        this.socket?.emit('note-update', { trackId, noteId, updates });
    }

    emitNoteDelete(trackId, noteId) {
        this.socket?.emit('note-delete', { trackId, noteId });
    }

    emitNotesBatchUpdate(trackId, notes) {
        this.socket?.emit('notes-batch-update', { trackId, notes });
    }

    // ===== Track Operations =====

    emitTrackUpdate(trackId, updates) {
        this.socket?.emit('track-update', { trackId, updates });
    }

    emitTrackAdd(track) {
        this.socket?.emit('track-add', { track });
    }

    emitTrackDelete(trackId) {
        this.socket?.emit('track-delete', { trackId });
    }

    // ===== Project Operations =====

    emitProjectUpdate(updates) {
        this.socket?.emit('project-update', { updates });
    }

    // ===== Cursor & Presence =====

    emitCursorMove(position) {
        this.socket?.emit('cursor-move', { position });
    }

    emitSelectionChange(selection) {
        this.socket?.emit('selection-change', { selection });
    }

    // ===== Playback Sync =====

    emitPlaybackSync(action, position) {
        this.socket?.emit('playback-sync', { action, position });
    }

    // ===== Chat =====

    sendChatMessage(message) {
        this.socket?.emit('chat-message', { message });
    }

    // ===== Event Listeners =====

    on(event, callback) {
        if (this.socket) {
            this.socket.on(event, callback);

            // Store for cleanup
            if (!this.listeners.has(event)) {
                this.listeners.set(event, []);
            }
            this.listeners.get(event).push(callback);
        }
    }

    off(event, callback) {
        if (this.socket) {
            this.socket.off(event, callback);

            const eventListeners = this.listeners.get(event);
            if (eventListeners) {
                const index = eventListeners.indexOf(callback);
                if (index > -1) {
                    eventListeners.splice(index, 1);
                }
            }
        }
    }

    // Remove all listeners for an event
    removeAllListeners(event) {
        if (this.socket) {
            this.socket.removeAllListeners(event);
            this.listeners.delete(event);
        }
    }

    // Clear all listeners
    clearAllListeners() {
        if (this.socket) {
            this.listeners.forEach((callbacks, event) => {
                this.socket.removeAllListeners(event);
            });
            this.listeners.clear();
        }
    }
}

// Export singleton instance
const socketService = new SocketService();
export default socketService;
