import { useEffect, useRef, useCallback } from 'react';
import socketService from '../services/socket';
import useMidiStore from '../store/midiStore';
import useProjectStore from '../store/projectStore';

export default function useSocket(projectId, user) {
    const socketRef = useRef(null);
    const { updateTrack, addTrack, deleteTrack, addNote, updateNote, deleteNote, setTracks } = useMidiStore();
    const { updateProjectLocal } = useProjectStore();

    // Initialize socket connection
    useEffect(() => {
        if (!projectId || !user) return;

        // Connect to socket
        socketService.connect({
            userId: user.id || user._id,
            username: user.username,
            token: localStorage.getItem('token'),
        });

        socketRef.current = socketService.getSocket();

        // Join project room
        socketService.joinProject(projectId, user.id || user._id, user.username);

        // Setup event listeners
        setupListeners();

        // Cleanup on unmount
        return () => {
            socketService.leaveProject();
            socketService.clearAllListeners();
        };
    }, [projectId, user]);

    const setupListeners = useCallback(() => {
        // Room users
        socketService.on('room-users', (users) => {
            console.log('📍 Room users:', users);
        });

        // User joined
        socketService.on('user-joined', (userInfo) => {
            console.log('👋 User joined:', userInfo.username);
        });

        // User left
        socketService.on('user-left', ({ socketId }) => {
            console.log('👋 User left:', socketId);
        });

        // Note events
        socketService.on('note-added', ({ trackId, note }) => {
            const tracks = useMidiStore.getState().tracks;
            const track = tracks.find((t) => t._id === trackId);
            if (track && !track.notes.find((n) => n.id === note.id)) {
                useMidiStore.setState((state) => ({
                    tracks: state.tracks.map((t) =>
                        t._id === trackId ? { ...t, notes: [...t.notes, note] } : t
                    ),
                }));
            }
        });

        socketService.on('note-updated', ({ trackId, noteId, updates }) => {
            useMidiStore.getState().updateNote(trackId, noteId, updates);
        });

        socketService.on('note-deleted', ({ trackId, noteId }) => {
            useMidiStore.setState((state) => ({
                tracks: state.tracks.map((t) =>
                    t._id === trackId
                        ? { ...t, notes: t.notes.filter((n) => n.id !== noteId) }
                        : t
                ),
            }));
        });

        socketService.on('notes-batch-updated', ({ trackId, notes }) => {
            useMidiStore.setState((state) => ({
                tracks: state.tracks.map((t) =>
                    t._id === trackId ? { ...t, notes } : t
                ),
            }));
        });

        // Track events
        socketService.on('track-updated', ({ trackId, updates }) => {
            useMidiStore.getState().updateTrack(trackId, updates);
        });

        socketService.on('track-added', ({ track }) => {
            useMidiStore.getState().addTrack(track);
        });

        socketService.on('track-deleted', ({ trackId }) => {
            useMidiStore.getState().deleteTrack(trackId);
        });

        // Project events
        socketService.on('project-updated', ({ updates }) => {
            useProjectStore.getState().updateProjectLocal(updates);
        });

        // Cursor events
        socketService.on('cursor-moved', ({ socketId, position }) => {
            // Handle cursor display in UI
            console.log('Cursor moved:', socketId, position);
        });

        // Playback sync
        socketService.on('playback-synced', ({ action, position }) => {
            console.log('Playback synced:', action, position);
        });

        // Chat
        socketService.on('chat-message', (message) => {
            console.log('Chat message:', message);
        });

        // Errors
        socketService.on('error', ({ message }) => {
            console.error('Socket error:', message);
        });
    }, []);

    // Emit functions
    const emitNoteAdd = useCallback((trackId, note) => {
        socketService.emitNoteAdd(trackId, note);
    }, []);

    const emitNoteUpdate = useCallback((trackId, noteId, updates) => {
        socketService.emitNoteUpdate(trackId, noteId, updates);
    }, []);

    const emitNoteDelete = useCallback((trackId, noteId) => {
        socketService.emitNoteDelete(trackId, noteId);
    }, []);

    const emitTrackUpdate = useCallback((trackId, updates) => {
        socketService.emitTrackUpdate(trackId, updates);
    }, []);

    const emitTrackAdd = useCallback((track) => {
        socketService.emitTrackAdd(track);
    }, []);

    const emitTrackDelete = useCallback((trackId) => {
        socketService.emitTrackDelete(trackId);
    }, []);

    const emitProjectUpdate = useCallback((updates) => {
        socketService.emitProjectUpdate(updates);
    }, []);

    const emitCursorMove = useCallback((position) => {
        socketService.emitCursorMove(position);
    }, []);

    const emitPlaybackSync = useCallback((action, position) => {
        socketService.emitPlaybackSync(action, position);
    }, []);

    const sendChatMessage = useCallback((message) => {
        socketService.sendChatMessage(message);
    }, []);

    return {
        socket: socketRef.current,
        emitNoteAdd,
        emitNoteUpdate,
        emitNoteDelete,
        emitTrackUpdate,
        emitTrackAdd,
        emitTrackDelete,
        emitProjectUpdate,
        emitCursorMove,
        emitPlaybackSync,
        sendChatMessage,
    };
}
