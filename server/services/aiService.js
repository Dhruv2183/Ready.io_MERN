const Anthropic = require('@anthropic-ai/sdk');
const config = require('../config/env');

class AIService {
    constructor() {
        if (config.claudeApiKey && config.claudeApiKey !== 'your-claude-api-key-here') {
            this.client = new Anthropic({
                apiKey: config.claudeApiKey
            });
        } else {
            this.client = null;
            console.warn('⚠️ Claude API key not configured. AI features will use mock responses.');
        }
    }

    // Convert MIDI note number to note name
    midiToNoteName(midi) {
        const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
        const octave = Math.floor(midi / 12) - 1;
        const note = notes[midi % 12];
        return `${note}${octave}`;
    }

    // Convert note name to MIDI number
    noteNameToMidi(noteName) {
        const notes = { 'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11 };
        const match = noteName.match(/^([A-G]#?|[A-G]b?)(-?\d+)$/);
        if (!match) return null;
        const [, note, octave] = match;
        return notes[note] + (parseInt(octave) + 1) * 12;
    }

    // Format notes for AI prompt
    formatNotesForPrompt(notes) {
        return notes.map(n => ({
            note: this.midiToNoteName(n.pitch),
            startTime: n.startTime,
            duration: n.duration,
            velocity: n.velocity
        }));
    }

    // Generate harmony suggestions
    async suggestHarmony(notes, projectSettings) {
        const { key = 'C', scale = 'major', bpm = 120 } = projectSettings;

        if (!this.client) {
            return this.getMockHarmonySuggestion(notes, key, scale);
        }

        const formattedNotes = this.formatNotesForPrompt(notes);

        const prompt = `You are an expert music composer and music theory specialist. Analyze the following melody and suggest harmony notes to accompany it.

Current melody notes (in order of time):
${JSON.stringify(formattedNotes, null, 2)}

Musical context:
- Key: ${key} ${scale}
- BPM: ${bpm}
- Ticks per beat: 480

Please suggest harmony notes that would complement this melody. Return your response as a JSON object with this structure:
{
  "analysis": "Brief analysis of the melody's harmonic characteristics",
  "chordProgression": ["Chord1", "Chord2", ...],
  "suggestedNotes": [
    { "note": "C4", "startTime": 0, "duration": 480, "velocity": 80 },
    ...
  ],
  "explanation": "Brief explanation of why these harmonies work well"
}

Only return the JSON object, no additional text.`;

        try {
            const response = await this.client.messages.create({
                model: 'claude-3-5-sonnet-20241022',
                max_tokens: 2000,
                messages: [{ role: 'user', content: prompt }]
            });

            const content = response.content[0].text;
            const jsonMatch = content.match(/\{[\s\S]*\}/);

            if (jsonMatch) {
                const result = JSON.parse(jsonMatch[0]);
                // Convert note names back to MIDI
                result.suggestedNotes = result.suggestedNotes.map(n => ({
                    ...n,
                    pitch: this.noteNameToMidi(n.note),
                    id: `ai-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
                })).filter(n => n.pitch !== null);
                return result;
            }

            return this.getMockHarmonySuggestion(notes, key, scale);
        } catch (error) {
            console.error('AI harmony suggestion error:', error);
            return this.getMockHarmonySuggestion(notes, key, scale);
        }
    }

    // Generate chord progression suggestions
    async suggestChordProgression(settings) {
        const { key = 'C', scale = 'major', mood = 'happy', bars = 4 } = settings;

        if (!this.client) {
            return this.getMockChordProgression(key, scale, mood, bars);
        }

        const prompt = `You are an expert music composer. Suggest a chord progression for the following criteria:

- Key: ${key} ${scale}
- Mood/style: ${mood}
- Number of bars: ${bars}

Return a JSON object with this structure:
{
  "progression": ["Chord1", "Chord2", ...],
  "romanNumerals": ["I", "IV", "V", "I"],
  "voicings": [
    { "chord": "C", "notes": ["C4", "E4", "G4"], "bar": 1 },
    ...
  ],
  "explanation": "Brief explanation of why this progression works for the mood"
}

Only return the JSON object, no additional text.`;

        try {
            const response = await this.client.messages.create({
                model: 'claude-3-5-sonnet-20241022',
                max_tokens: 1500,
                messages: [{ role: 'user', content: prompt }]
            });

            const content = response.content[0].text;
            const jsonMatch = content.match(/\{[\s\S]*\}/);

            if (jsonMatch) {
                const result = JSON.parse(jsonMatch[0]);
                // Convert voicings to MIDI
                result.voicings = result.voicings.map(v => ({
                    ...v,
                    midiNotes: v.notes.map(n => this.noteNameToMidi(n)).filter(Boolean)
                }));
                return result;
            }

            return this.getMockChordProgression(key, scale, mood, bars);
        } catch (error) {
            console.error('AI chord progression error:', error);
            return this.getMockChordProgression(key, scale, mood, bars);
        }
    }

    // Generate melody variations
    async suggestMelodyVariation(notes, style = 'similar') {
        if (!this.client) {
            return this.getMockMelodyVariation(notes, style);
        }

        const formattedNotes = this.formatNotesForPrompt(notes);

        const prompt = `You are an expert music composer. Create a variation of the following melody:

Original melody:
${JSON.stringify(formattedNotes, null, 2)}

Variation style: ${style} (options: similar, embellished, simplified, inverted, retrograde)

Return a JSON object with this structure:
{
  "variationType": "${style}",
  "description": "Brief description of changes made",
  "originalMotifs": ["Description of identified motifs"],
  "variationNotes": [
    { "note": "C4", "startTime": 0, "duration": 480, "velocity": 100 },
    ...
  ]
}

Only return the JSON object, no additional text.`;

        try {
            const response = await this.client.messages.create({
                model: 'claude-3-5-sonnet-20241022',
                max_tokens: 2000,
                messages: [{ role: 'user', content: prompt }]
            });

            const content = response.content[0].text;
            const jsonMatch = content.match(/\{[\s\S]*\}/);

            if (jsonMatch) {
                const result = JSON.parse(jsonMatch[0]);
                result.variationNotes = result.variationNotes.map(n => ({
                    ...n,
                    pitch: this.noteNameToMidi(n.note),
                    id: `ai-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
                })).filter(n => n.pitch !== null);
                return result;
            }

            return this.getMockMelodyVariation(notes, style);
        } catch (error) {
            console.error('AI melody variation error:', error);
            return this.getMockMelodyVariation(notes, style);
        }
    }

    // Mock responses for when API is not available
    getMockHarmonySuggestion(notes, key, scale) {
        // Generate simple harmony based on thirds
        const suggestedNotes = notes.slice(0, 8).map(n => ({
            id: `ai-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            pitch: n.pitch - 4, // Fourth below (approximating harmony)
            startTime: n.startTime,
            duration: n.duration,
            velocity: Math.round(n.velocity * 0.8)
        }));

        return {
            analysis: `Mock analysis: Melody in ${key} ${scale} with clear tonal center`,
            chordProgression: ['I', 'IV', 'V', 'I'],
            suggestedNotes,
            explanation: 'These harmony notes form consonant intervals with the melody (demo mode - connect Claude API for real suggestions)'
        };
    }

    getMockChordProgression(key, scale, mood, bars) {
        const progressions = {
            happy: ['I', 'IV', 'V', 'I'],
            sad: ['i', 'iv', 'v', 'i'],
            epic: ['I', 'V', 'vi', 'IV'],
            chill: ['IΔ7', 'vi7', 'ii7', 'V7']
        };

        const prog = progressions[mood] || progressions.happy;
        const chordBars = [];
        for (let i = 0; i < bars; i++) {
            chordBars.push(prog[i % prog.length]);
        }

        return {
            progression: chordBars,
            romanNumerals: chordBars,
            voicings: chordBars.map((chord, i) => ({
                chord,
                notes: ['C4', 'E4', 'G4'],
                bar: i + 1,
                midiNotes: [60, 64, 67]
            })),
            explanation: `Mock ${mood} progression in ${key} ${scale} (demo mode - connect Claude API for real suggestions)`
        };
    }

    getMockMelodyVariation(notes, style) {
        // Simple variation: shift notes slightly
        const variations = {
            similar: notes.map(n => ({ ...n, pitch: n.pitch, id: `ai-${Date.now()}-${Math.random().toString(36).substr(2, 9)}` })),
            embellished: notes.flatMap(n => [
                { ...n, duration: n.duration / 2, id: `ai-${Date.now()}-${Math.random().toString(36).substr(2, 9)}` },
                { ...n, pitch: n.pitch + 2, startTime: n.startTime + n.duration / 2, duration: n.duration / 2, id: `ai-${Date.now()}-${Math.random().toString(36).substr(2, 9)}` }
            ]),
            simplified: notes.filter((_, i) => i % 2 === 0).map(n => ({ ...n, duration: n.duration * 2, id: `ai-${Date.now()}-${Math.random().toString(36).substr(2, 9)}` })),
            inverted: notes.map(n => ({ ...n, pitch: 60 + (60 - n.pitch), id: `ai-${Date.now()}-${Math.random().toString(36).substr(2, 9)}` })),
            retrograde: [...notes].reverse().map((n, i) => ({ ...n, startTime: notes[i].startTime, id: `ai-${Date.now()}-${Math.random().toString(36).substr(2, 9)}` }))
        };

        return {
            variationType: style,
            description: `Mock ${style} variation (demo mode - connect Claude API for real suggestions)`,
            originalMotifs: ['Primary melodic phrase identified'],
            variationNotes: variations[style] || variations.similar
        };
    }
}

module.exports = new AIService();
