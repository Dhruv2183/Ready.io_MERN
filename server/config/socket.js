// Socket.io configuration and room management
const config = require('./env');

const configureSocket = (io) => {
    // Middleware for authentication (optional)
    io.use((socket, next) => {
        const token = socket.handshake.auth.token;
        // For now, allow all connections
        // In production, verify JWT token here
        socket.userId = socket.handshake.auth.userId || 'anonymous';
        socket.username = socket.handshake.auth.username || 'Anonymous';
        next();
    });

    return io;
};

// Room management
class RoomManager {
    constructor() {
        this.rooms = new Map(); // projectId -> Set of { socketId, userId, username, color }
        this.socketToRoom = new Map(); // socketId -> projectId
    }

    // Add user to room
    joinRoom(socketId, projectId, userInfo) {
        if (!this.rooms.has(projectId)) {
            this.rooms.set(projectId, new Map());
        }

        this.rooms.get(projectId).set(socketId, {
            socketId,
            ...userInfo,
            joinedAt: Date.now()
        });

        this.socketToRoom.set(socketId, projectId);

        return this.getRoomUsers(projectId);
    }

    // Remove user from room
    leaveRoom(socketId) {
        const projectId = this.socketToRoom.get(socketId);

        if (projectId && this.rooms.has(projectId)) {
            this.rooms.get(projectId).delete(socketId);

            // Clean up empty rooms
            if (this.rooms.get(projectId).size === 0) {
                this.rooms.delete(projectId);
            }
        }

        this.socketToRoom.delete(socketId);

        return projectId;
    }

    // Get all users in a room
    getRoomUsers(projectId) {
        if (!this.rooms.has(projectId)) return [];
        return Array.from(this.rooms.get(projectId).values());
    }

    // Get room for socket
    getSocketRoom(socketId) {
        return this.socketToRoom.get(socketId);
    }

    // Update user info
    updateUser(socketId, updates) {
        const projectId = this.socketToRoom.get(socketId);
        if (projectId && this.rooms.has(projectId)) {
            const room = this.rooms.get(projectId);
            if (room.has(socketId)) {
                const user = room.get(socketId);
                room.set(socketId, { ...user, ...updates });
            }
        }
    }
}

module.exports = { configureSocket, RoomManager };
