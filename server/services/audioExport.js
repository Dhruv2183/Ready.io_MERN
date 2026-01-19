const MidiWriter = require('midi-writer-js');
const { exec } = require('child_process');
const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');

class AudioExportService {
    constructor() {
        this.exportDir = path.join(__dirname, '../exports');
        this.ensureExportDir();
    }

    async ensureExportDir() {
        try {
            await fs.mkdir(this.exportDir, { recursive: true });
        } catch (error) {
            console.error('Failed to create export directory:', error);
        }
    }

    // Convert ticks to duration string for midi-writer-js
    ticksToDuration(ticks, ticksPerBeat = 480) {
        const beats = ticks / ticksPerBeat;
        if (beats >= 4) return '1';      // Whole note
        if (beats >= 2) return '2';      // Half note
        if (beats >= 1) return '4';      // Quarter note
        if (beats >= 0.5) return '8';    // Eighth note
        if (beats >= 0.25) return '16';  // Sixteenth note
        return '32';                      // Thirty-second note
    }

    // Generate MIDI file from tracks
    async generateMidi(tracks, projectSettings = {}) {
        const { bpm = 120 } = projectSettings;

        const midiTracks = tracks.map(track => {
            const midiTrack = new MidiWriter.Track();
            midiTrack.setTempo(bpm);
            midiTrack.addTrackName(track.name);

            // Sort notes by start time
            const sortedNotes = [...track.notes].sort((a, b) => a.startTime - b.startTime);

            let lastTime = 0;

            sortedNotes.forEach(note => {
                const wait = note.startTime - lastTime;

                midiTrack.addEvent(new MidiWriter.NoteEvent({
                    pitch: note.pitch,
                    duration: this.ticksToDuration(note.duration),
                    velocity: note.velocity,
                    wait: wait > 0 ? `T${wait}` : '0'
                }));

                lastTime = note.startTime + note.duration;
            });

            return midiTrack;
        });

        const write = new MidiWriter.Writer(midiTracks);
        return write.buildFile();
    }

    // Export project as MIDI file
    async exportToMidi(tracks, projectSettings, projectName = 'untitled') {
        const jobId = uuidv4();
        const filename = `${projectName.replace(/[^a-z0-9]/gi, '_')}_${jobId}.mid`;
        const filepath = path.join(this.exportDir, filename);

        try {
            const midiData = await this.generateMidi(tracks, projectSettings);
            await fs.writeFile(filepath, Buffer.from(midiData));

            return {
                success: true,
                jobId,
                filename,
                filepath,
                format: 'midi'
            };
        } catch (error) {
            console.error('MIDI export error:', error);
            throw error;
        }
    }

    // Export project as WAV (requires timidity or fluidsynth)
    async exportToWav(tracks, projectSettings, projectName = 'untitled') {
        // First generate MIDI
        const midiResult = await this.exportToMidi(tracks, projectSettings, projectName);

        const jobId = uuidv4();
        const wavFilename = `${projectName.replace(/[^a-z0-9]/gi, '_')}_${jobId}.wav`;
        const wavFilepath = path.join(this.exportDir, wavFilename);

        return new Promise((resolve, reject) => {
            // Try timidity first, then fluidsynth
            const command = `timidity "${midiResult.filepath}" -Ow -o "${wavFilepath}"`;

            exec(command, async (error, stdout, stderr) => {
                if (error) {
                    // Fallback: just return the MIDI file with a note
                    console.warn('WAV export failed (timidity not installed):', error.message);
                    resolve({
                        success: true,
                        jobId,
                        filename: midiResult.filename,
                        filepath: midiResult.filepath,
                        format: 'midi',
                        note: 'WAV export requires timidity. MIDI file generated instead.'
                    });
                    return;
                }

                // Clean up MIDI file
                try {
                    await fs.unlink(midiResult.filepath);
                } catch (e) {
                    // Ignore cleanup errors
                }

                resolve({
                    success: true,
                    jobId,
                    filename: wavFilename,
                    filepath: wavFilepath,
                    format: 'wav'
                });
            });
        });
    }

    // Export project as MP3 (requires ffmpeg)
    async exportToMp3(tracks, projectSettings, projectName = 'untitled') {
        // First generate WAV
        const wavResult = await this.exportToWav(tracks, projectSettings, projectName);

        if (wavResult.format === 'midi') {
            return wavResult; // Return MIDI if WAV conversion failed
        }

        const jobId = uuidv4();
        const mp3Filename = `${projectName.replace(/[^a-z0-9]/gi, '_')}_${jobId}.mp3`;
        const mp3Filepath = path.join(this.exportDir, mp3Filename);

        return new Promise((resolve, reject) => {
            const command = `ffmpeg -i "${wavResult.filepath}" -codec:a libmp3lame -qscale:a 2 "${mp3Filepath}"`;

            exec(command, async (error, stdout, stderr) => {
                if (error) {
                    console.warn('MP3 export failed (ffmpeg not installed):', error.message);
                    resolve({
                        ...wavResult,
                        note: 'MP3 export requires ffmpeg. WAV file generated instead.'
                    });
                    return;
                }

                // Clean up WAV file
                try {
                    await fs.unlink(wavResult.filepath);
                } catch (e) {
                    // Ignore cleanup errors
                }

                resolve({
                    success: true,
                    jobId,
                    filename: mp3Filename,
                    filepath: mp3Filepath,
                    format: 'mp3'
                });
            });
        });
    }

    // Get file for download
    async getExportFile(filename) {
        const filepath = path.join(this.exportDir, filename);

        try {
            await fs.access(filepath);
            return filepath;
        } catch (error) {
            return null;
        }
    }

    // Cleanup old export files (call periodically)
    async cleanupOldExports(maxAgeHours = 24) {
        try {
            const files = await fs.readdir(this.exportDir);
            const now = Date.now();
            const maxAge = maxAgeHours * 60 * 60 * 1000;

            for (const file of files) {
                const filepath = path.join(this.exportDir, file);
                const stats = await fs.stat(filepath);

                if (now - stats.mtimeMs > maxAge) {
                    await fs.unlink(filepath);
                }
            }
        } catch (error) {
            console.error('Export cleanup error:', error);
        }
    }
}

module.exports = new AudioExportService();
