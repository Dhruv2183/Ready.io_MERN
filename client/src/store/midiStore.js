import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';

const useMidiStore = create((set, get) => ({
    tracks: [],
    selectedTrackId: null,
    selectedNotes: [],
    clipboard: [],
    isPlaying: false,
    currentTime: 0,
    bpm: 120,
    ticksPerBeat: 480,

    // Set tracks from project
    setTracks: (tracks) => set({ tracks }),

    // Select track
    selectTrack: (trackId) => set({ selectedTrackId: trackId }),

    // Add track
    addTrack: (track) => {
        set((state) => ({
            tracks: [...state.tracks, track],
        }));
    },

    // Update track
    updateTrack: (trackId, updates) => {
        set((state) => ({
            tracks: state.tracks.map((t) =>
                t._id === trackId ? { ...t, ...updates } : t
            ),
        }));
    },

    // Delete track
    deleteTrack: (trackId) => {
        set((state) => ({
            tracks: state.tracks.filter((t) => t._id !== trackId),
            selectedTrackId: state.selectedTrackId === trackId ? null : state.selectedTrackId,
        }));
    },

    // Add note to track
    addNote: (trackId, note) => {
        const newNote = {
            id: uuidv4(),
            ...note,
            velocity: note.velocity || 100,
        };

        set((state) => ({
            tracks: state.tracks.map((t) =>
                t._id === trackId
                    ? { ...t, notes: [...t.notes, newNote] }
                    : t
            ),
        }));

        return newNote;
    },

    // Update note
    updateNote: (trackId, noteId, updates) => {
        set((state) => ({
            tracks: state.tracks.map((t) =>
                t._id === trackId
                    ? {
                        ...t,
                        notes: t.notes.map((n) =>
                            n.id === noteId ? { ...n, ...updates } : n
                        ),
                    }
                    : t
            ),
        }));
    },

    // Delete note
    deleteNote: (trackId, noteId) => {
        set((state) => ({
            tracks: state.tracks.map((t) =>
                t._id === trackId
                    ? { ...t, notes: t.notes.filter((n) => n.id !== noteId) }
                    : t
            ),
            selectedNotes: state.selectedNotes.filter((n) => n.noteId !== noteId),
        }));
    },

    // Select notes
    selectNotes: (notes) => set({ selectedNotes: notes }),

    // Add to selection
    addToSelection: (note) => {
        set((state) => ({
            selectedNotes: [...state.selectedNotes, note],
        }));
    },

    // Clear selection
    clearSelection: () => set({ selectedNotes: [] }),

    // Copy selected notes
    copyNotes: () => {
        const { tracks, selectedNotes } = get();
        const copiedNotes = selectedNotes.map(({ trackId, noteId }) => {
            const track = tracks.find((t) => t._id === trackId);
            const note = track?.notes.find((n) => n.id === noteId);
            return note ? { ...note, trackId } : null;
        }).filter(Boolean);

        set({ clipboard: copiedNotes });
    },

    // Paste notes
    pasteNotes: (targetTrackId, timeOffset = 0) => {
        const { clipboard } = get();

        if (clipboard.length === 0) return [];

        const minStartTime = Math.min(...clipboard.map((n) => n.startTime));
        const newNotes = [];

        set((state) => {
            const updatedTracks = state.tracks.map((t) => {
                if (t._id === targetTrackId) {
                    const notesToAdd = clipboard.map((note) => ({
                        id: uuidv4(),
                        pitch: note.pitch,
                        startTime: note.startTime - minStartTime + timeOffset,
                        duration: note.duration,
                        velocity: note.velocity,
                    }));
                    newNotes.push(...notesToAdd);
                    return { ...t, notes: [...t.notes, ...notesToAdd] };
                }
                return t;
            });
            return { tracks: updatedTracks };
        });

        return newNotes;
    },

    // Delete selected notes
    deleteSelectedNotes: () => {
        const { selectedNotes } = get();

        set((state) => ({
            tracks: state.tracks.map((t) => ({
                ...t,
                notes: t.notes.filter(
                    (n) => !selectedNotes.some(
                        (sel) => sel.trackId === t._id && sel.noteId === n.id
                    )
                ),
            })),
            selectedNotes: [],
        }));
    },

    // Transpose selected notes
    transposeSelected: (semitones) => {
        const { selectedNotes } = get();

        set((state) => ({
            tracks: state.tracks.map((t) => ({
                ...t,
                notes: t.notes.map((n) => {
                    const isSelected = selectedNotes.some(
                        (sel) => sel.trackId === t._id && sel.noteId === n.id
                    );
                    if (isSelected) {
                        const newPitch = Math.max(0, Math.min(127, n.pitch + semitones));
                        return { ...n, pitch: newPitch };
                    }
                    return n;
                }),
            })),
        }));
    },

    // Quantize notes
    quantizeNotes: (trackId, gridSize = 480) => {
        set((state) => ({
            tracks: state.tracks.map((t) => {
                if (t._id === trackId) {
                    return {
                        ...t,
                        notes: t.notes.map((n) => ({
                            ...n,
                            startTime: Math.round(n.startTime / gridSize) * gridSize,
                            duration: Math.max(gridSize / 4, Math.round(n.duration / gridSize) * gridSize),
                        })),
                    };
                }
                return t;
            }),
        }));
    },

    // Playback state
    setPlaying: (isPlaying) => set({ isPlaying }),
    setCurrentTime: (currentTime) => set({ currentTime }),
    setBpm: (bpm) => set({ bpm }),

    // Get notes for playback
    getNotesForPlayback: () => {
        const { tracks } = get();
        return tracks
            .filter((t) => !t.muted)
            .flatMap((t) =>
                t.notes.map((n) => ({
                    ...n,
                    trackId: t._id,
                    instrument: t.instrument,
                    volume: t.volume,
                    pan: t.pan,
                }))
            )
            .sort((a, b) => a.startTime - b.startTime);
    },

    // Get track by ID
    getTrack: (trackId) => {
        return get().tracks.find((t) => t._id === trackId);
    },
}));

export default useMidiStore;
