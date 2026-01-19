import * as Tone from 'tone';

class AudioService {
    constructor() {
        this.synths = new Map();
        this.isInitialized = false;
        this.masterVolume = null;
        this.scheduledEvents = [];
    }

    // Initialize audio context (must be called after user interaction)
    async initialize() {
        if (this.isInitialized) return;

        await Tone.start();
        this.masterVolume = new Tone.Volume(-6).toDestination();
        this.isInitialized = true;
        console.log('🔊 Audio engine initialized');
    }

    // Create a synth for a specific instrument
    createSynth(instrument = 'synth') {
        let synth;

        switch (instrument) {
            case 'piano':
                synth = new Tone.PolySynth(Tone.Synth, {
                    oscillator: { type: 'triangle' },
                    envelope: {
                        attack: 0.02,
                        decay: 0.3,
                        sustain: 0.2,
                        release: 0.8,
                    },
                });
                break;

            case 'bass':
                synth = new Tone.PolySynth(Tone.Synth, {
                    oscillator: { type: 'sawtooth' },
                    envelope: {
                        attack: 0.01,
                        decay: 0.2,
                        sustain: 0.8,
                        release: 0.3,
                    },
                });
                break;

            case 'strings':
                synth = new Tone.PolySynth(Tone.Synth, {
                    oscillator: { type: 'sine' },
                    envelope: {
                        attack: 0.5,
                        decay: 0.3,
                        sustain: 0.8,
                        release: 1.5,
                    },
                });
                break;

            case 'pad':
                synth = new Tone.PolySynth(Tone.Synth, {
                    oscillator: { type: 'sine' },
                    envelope: {
                        attack: 0.8,
                        decay: 0.5,
                        sustain: 0.9,
                        release: 2,
                    },
                });
                break;

            case 'lead':
                synth = new Tone.PolySynth(Tone.Synth, {
                    oscillator: { type: 'square' },
                    envelope: {
                        attack: 0.01,
                        decay: 0.1,
                        sustain: 0.5,
                        release: 0.4,
                    },
                });
                break;

            case 'pluck':
                synth = new Tone.PolySynth(Tone.Synth, {
                    oscillator: { type: 'triangle' },
                    envelope: {
                        attack: 0.001,
                        decay: 0.4,
                        sustain: 0,
                        release: 0.4,
                    },
                });
                break;

            default:
                synth = new Tone.PolySynth(Tone.Synth, {
                    oscillator: { type: 'sawtooth' },
                    envelope: {
                        attack: 0.01,
                        decay: 0.2,
                        sustain: 0.5,
                        release: 0.5,
                    },
                });
        }

        if (this.masterVolume) {
            synth.connect(this.masterVolume);
        } else {
            synth.toDestination();
        }
        return synth;
    }

    // Get or create synth for a track
    getSynth(trackId, instrument = 'synth') {
        if (!this.synths.has(trackId)) {
            this.synths.set(trackId, this.createSynth(instrument));
        }
        return this.synths.get(trackId);
    }

    // Update synth instrument for a track
    updateTrackInstrument(trackId, instrument) {
        if (this.synths.has(trackId)) {
            this.synths.get(trackId).dispose();
        }
        this.synths.set(trackId, this.createSynth(instrument));
    }

    // Set track volume
    setTrackVolume(trackId, volume) {
        const synth = this.synths.get(trackId);
        if (synth) {
            const db = volume > 0 ? Tone.gainToDb(volume) : -Infinity;
            synth.volume.value = db;
        }
    }

    // Set master volume
    setMasterVolume(volume) {
        if (this.masterVolume) {
            const db = volume > 0 ? Tone.gainToDb(volume) : -Infinity;
            this.masterVolume.volume.value = db;
        }
    }

    // Convert MIDI note number to frequency/note name
    midiToNote(midi) {
        const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
        const octave = Math.floor(midi / 12) - 1;
        const note = notes[midi % 12];
        return `${note}${octave}`;
    }

    // Play a single note immediately (for preview)
    playNote(trackId, pitch, velocity = 100, duration = 0.5, instrument = 'synth') {
        if (!this.isInitialized) return;

        const synth = this.getSynth(trackId, instrument);
        const note = this.midiToNote(pitch);
        const velocityNormalized = velocity / 127;

        synth.triggerAttackRelease(note, duration, Tone.now(), velocityNormalized);
    }

    // Stop all notes on a track
    stopTrack(trackId) {
        const synth = this.synths.get(trackId);
        if (synth) {
            synth.releaseAll();
        }
    }

    // Stop all notes
    stopAll() {
        this.synths.forEach((synth) => {
            synth.releaseAll();
        });
    }

    // Schedule notes for playback
    scheduleNotes(notes, bpm = 120, ticksPerBeat = 480) {
        this.clearScheduledEvents();

        const secondsPerTick = 60 / (bpm * ticksPerBeat);

        notes.forEach((note) => {
            const startTime = note.startTime * secondsPerTick;
            const duration = note.duration * secondsPerTick;
            const noteStr = this.midiToNote(note.pitch);
            const velocity = (note.velocity || 100) / 127;

            const synth = this.getSynth(note.trackId, note.instrument);

            if (note.volume !== undefined) {
                this.setTrackVolume(note.trackId, note.volume);
            }

            const eventId = Tone.Transport.schedule((time) => {
                synth.triggerAttackRelease(noteStr, duration, time, velocity);
            }, startTime);

            this.scheduledEvents.push(eventId);
        });
    }

    // Clear scheduled events
    clearScheduledEvents() {
        this.scheduledEvents.forEach((id) => {
            Tone.Transport.clear(id);
        });
        this.scheduledEvents = [];
    }

    // Start playback
    async play(notes, bpm = 120, ticksPerBeat = 480, startPosition = 0) {
        await this.initialize();

        Tone.Transport.bpm.value = bpm;
        this.scheduleNotes(notes, bpm, ticksPerBeat);

        const secondsPerTick = 60 / (bpm * ticksPerBeat);
        Tone.Transport.seconds = startPosition * secondsPerTick;

        Tone.Transport.start();
    }

    // Pause playback
    pause() {
        Tone.Transport.pause();
    }

    // Stop playback
    stop() {
        Tone.Transport.stop();
        this.clearScheduledEvents();
        this.stopAll();
    }

    // Get current position in ticks
    getCurrentPosition(bpm = 120, ticksPerBeat = 480) {
        const secondsPerTick = 60 / (bpm * ticksPerBeat);
        return Tone.Transport.seconds / secondsPerTick;
    }

    // Set playback position
    setPosition(position, bpm = 120, ticksPerBeat = 480) {
        const secondsPerTick = 60 / (bpm * ticksPerBeat);
        Tone.Transport.seconds = position * secondsPerTick;
    }

    // Set BPM
    setBpm(bpm) {
        Tone.Transport.bpm.value = bpm;
    }

    // Get BPM
    getBpm() {
        return Tone.Transport.bpm.value;
    }

    // Check if playing
    isPlaying() {
        return Tone.Transport.state === 'started';
    }

    // Dispose all synths
    dispose() {
        this.synths.forEach((synth) => {
            synth.dispose();
        });
        this.synths.clear();
        this.clearScheduledEvents();
        this.isInitialized = false;
    }
}

const audioService = new AudioService();
export default audioService;
