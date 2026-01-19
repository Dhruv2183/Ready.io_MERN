import { useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import useMidiStore from '../store/midiStore';
import useAudio from './useAudio';
import socketService from '../services/socket';

export default function useMidi() {
    const {
        tracks,
        selectedTrackId,
        selectedNotes,
        addNote: addNoteToStore,
        updateNote: updateNoteInStore,
        deleteNote: deleteNoteFromStore,
        selectNotes,
        clearSelection,
        copyNotes,
        pasteNotes,
        deleteSelectedNotes,
        transposeSelected,
        quantizeNotes,
    } = useMidiStore();

    const { playNote } = useAudio();

    // Add note with socket emission
    const addNote = useCallback((trackId, noteData) => {
        const note = {
            id: uuidv4(),
            pitch: noteData.pitch,
            startTime: noteData.startTime,
            duration: noteData.duration || 480,
            velocity: noteData.velocity || 100,
        };

        // Add to local store
        useMidiStore.setState((state) => ({
            tracks: state.tracks.map((t) =>
                t._id === trackId
                    ? { ...t, notes: [...t.notes, note] }
                    : t
            ),
        }));

        // Emit to socket
        socketService.emitNoteAdd(trackId, note);

        // Play preview
        const track = tracks.find((t) => t._id === trackId);
        if (track) {
            playNote(trackId, note.pitch, note.velocity, 0.3, track.instrument);
        }

        return note;
    }, [tracks, playNote]);

    // Update note with socket emission
    const updateNote = useCallback((trackId, noteId, updates) => {
        updateNoteInStore(trackId, noteId, updates);
        socketService.emitNoteUpdate(trackId, noteId, updates);
    }, [updateNoteInStore]);

    // Delete note with socket emission
    const deleteNote = useCallback((trackId, noteId) => {
        deleteNoteFromStore(trackId, noteId);
        socketService.emitNoteDelete(trackId, noteId);
    }, [deleteNoteFromStore]);

    // Get note from track
    const getNote = useCallback((trackId, noteId) => {
        const track = tracks.find((t) => t._id === trackId);
        return track?.notes.find((n) => n.id === noteId);
    }, [tracks]);

    // Get notes in time range
    const getNotesInRange = useCallback((trackId, startTime, endTime) => {
        const track = tracks.find((t) => t._id === trackId);
        if (!track) return [];

        return track.notes.filter((n) =>
            n.startTime < endTime && n.startTime + n.duration > startTime
        );
    }, [tracks]);

    // Get notes at pitch in time range
    const getNotesAtPitch = useCallback((trackId, pitch, startTime, endTime) => {
        const track = tracks.find((t) => t._id === trackId);
        if (!track) return [];

        return track.notes.filter((n) =>
            n.pitch === pitch &&
            n.startTime < endTime &&
            n.startTime + n.duration > startTime
        );
    }, [tracks]);

    // Check if note exists at position
    const noteExistsAt = useCallback((trackId, pitch, startTime) => {
        const track = tracks.find((t) => t._id === trackId);
        if (!track) return false;

        return track.notes.some((n) =>
            n.pitch === pitch &&
            n.startTime <= startTime &&
            n.startTime + n.duration > startTime
        );
    }, [tracks]);

    // Move selected notes
    const moveSelectedNotes = useCallback((pitchDelta, timeDelta) => {
        selectedNotes.forEach(({ trackId, noteId }) => {
            const note = getNote(trackId, noteId);
            if (note) {
                const newPitch = Math.max(0, Math.min(127, note.pitch + pitchDelta));
                const newStartTime = Math.max(0, note.startTime + timeDelta);
                updateNote(trackId, noteId, {
                    pitch: newPitch,
                    startTime: newStartTime,
                });
            }
        });
    }, [selectedNotes, getNote, updateNote]);

    // Resize selected notes
    const resizeSelectedNotes = useCallback((durationDelta) => {
        selectedNotes.forEach(({ trackId, noteId }) => {
            const note = getNote(trackId, noteId);
            if (note) {
                const newDuration = Math.max(60, note.duration + durationDelta);
                updateNote(trackId, noteId, { duration: newDuration });
            }
        });
    }, [selectedNotes, getNote, updateNote]);

    // Set velocity for selected notes
    const setSelectedVelocity = useCallback((velocity) => {
        const clampedVelocity = Math.max(1, Math.min(127, velocity));
        selectedNotes.forEach(({ trackId, noteId }) => {
            updateNote(trackId, noteId, { velocity: clampedVelocity });
        });
    }, [selectedNotes, updateNote]);

    // Convert pitch to note name
    const pitchToNoteName = useCallback((pitch) => {
        const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
        const octave = Math.floor(pitch / 12) - 1;
        const note = notes[pitch % 12];
        return `${note}${octave}`;
    }, []);

    // Convert note name to pitch
    const noteNameToPitch = useCallback((noteName) => {
        const notes = {
            'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3,
            'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8,
            'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11,
        };
        const match = noteName.match(/^([A-G]#?|[A-G]b?)(-?\d+)$/);
        if (!match) return null;
        const [, note, octave] = match;
        return notes[note] + (parseInt(octave) + 1) * 12;
    }, []);

    return {
        tracks,
        selectedTrackId,
        selectedNotes,
        addNote,
        updateNote,
        deleteNote,
        getNote,
        getNotesInRange,
        getNotesAtPitch,
        noteExistsAt,
        selectNotes,
        clearSelection,
        copyNotes,
        pasteNotes,
        deleteSelectedNotes,
        transposeSelected,
        quantizeNotes,
        moveSelectedNotes,
        resizeSelectedNotes,
        setSelectedVelocity,
        pitchToNoteName,
        noteNameToPitch,
    };
}
