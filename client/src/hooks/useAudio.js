import { useCallback, useRef } from 'react';
import audioService from '../services/audio';
import useMidiStore from '../store/midiStore';

export default function useAudio() {
    const animationRef = useRef(null);
    const { setPlaying, setCurrentTime, isPlaying, bpm, ticksPerBeat, getNotesForPlayback } = useMidiStore();

    // Initialize audio
    const initialize = useCallback(async () => {
        await audioService.initialize();
    }, []);

    // Play
    const play = useCallback(async (startPosition = 0) => {
        await initialize();

        const notes = getNotesForPlayback();
        await audioService.play(notes, bpm, ticksPerBeat, startPosition);
        setPlaying(true);

        // Start position tracking
        const updatePosition = () => {
            if (audioService.isPlaying()) {
                const position = audioService.getCurrentPosition(bpm, ticksPerBeat);
                setCurrentTime(position);
                animationRef.current = requestAnimationFrame(updatePosition);
            }
        };
        animationRef.current = requestAnimationFrame(updatePosition);
    }, [bpm, ticksPerBeat, getNotesForPlayback, setPlaying, setCurrentTime, initialize]);

    // Pause
    const pause = useCallback(() => {
        audioService.pause();
        setPlaying(false);
        if (animationRef.current) {
            cancelAnimationFrame(animationRef.current);
        }
    }, [setPlaying]);

    // Stop
    const stop = useCallback(() => {
        audioService.stop();
        setPlaying(false);
        setCurrentTime(0);
        if (animationRef.current) {
            cancelAnimationFrame(animationRef.current);
        }
    }, [setPlaying, setCurrentTime]);

    // Toggle play/pause
    const toggle = useCallback(() => {
        if (isPlaying) {
            pause();
        } else {
            play();
        }
    }, [isPlaying, play, pause]);

    // Play a single note (for preview)
    const playNote = useCallback(async (trackId, pitch, velocity = 100, duration = 0.5, instrument = 'synth') => {
        await initialize();
        audioService.playNote(trackId, pitch, velocity, duration, instrument);
    }, [initialize]);

    // Set position
    const setPosition = useCallback((position) => {
        audioService.setPosition(position, bpm, ticksPerBeat);
        setCurrentTime(position);
    }, [bpm, ticksPerBeat, setCurrentTime]);

    // Set BPM
    const updateBpm = useCallback((newBpm) => {
        audioService.setBpm(newBpm);
        useMidiStore.getState().setBpm(newBpm);
    }, []);

    // Update track instrument
    const updateTrackInstrument = useCallback((trackId, instrument) => {
        audioService.updateTrackInstrument(trackId, instrument);
    }, []);

    // Set track volume
    const setTrackVolume = useCallback((trackId, volume) => {
        audioService.setTrackVolume(trackId, volume);
    }, []);

    // Set master volume
    const setMasterVolume = useCallback((volume) => {
        audioService.setMasterVolume(volume);
    }, []);

    return {
        initialize,
        play,
        pause,
        stop,
        toggle,
        playNote,
        setPosition,
        updateBpm,
        updateTrackInstrument,
        setTrackVolume,
        setMasterVolume,
        isPlaying,
    };
}
