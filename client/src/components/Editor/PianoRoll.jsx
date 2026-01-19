import React, { useRef, useEffect, useCallback, useState } from 'react';
import { motion } from 'framer-motion';
import useMidi from '../../hooks/useMidi';
import useMidiStore from '../../store/midiStore';
import useAudio from '../../hooks/useAudio';
import './PianoRoll.css';

const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const OCTAVES = [7, 6, 5, 4, 3, 2, 1, 0];
const NOTE_HEIGHT = 20;
const BEAT_WIDTH = 60;
const TICKS_PER_BEAT = 480;
const KEYS_WIDTH = 60;

export default function PianoRoll({ trackId, bars = 16 }) {
    const canvasRef = useRef(null);
    const containerRef = useRef(null);
    const [scrollLeft, setScrollLeft] = useState(0);
    const [scrollTop, setScrollTop] = useState(NOTE_HEIGHT * 48); // Start at C4
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState(null);
    const [dragNote, setDragNote] = useState(null);
    const [gridSnap, setGridSnap] = useState(TICKS_PER_BEAT / 4); // 16th note

    const { tracks, currentTime, selectedNotes, bpm } = useMidiStore();
    const { addNote, updateNote, deleteNote, selectNotes, clearSelection, pitchToNoteName } = useMidi();
    const { playNote } = useAudio();

    const track = tracks.find((t) => t._id === trackId);
    const notes = track?.notes || [];

    const totalWidth = bars * 4 * BEAT_WIDTH;
    const totalHeight = 128 * NOTE_HEIGHT;

    // Draw the piano roll
    const draw = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const { width, height } = canvas;

        // Clear canvas
        ctx.fillStyle = '#12121a';
        ctx.fillRect(0, 0, width, height);

        // Draw grid
        drawGrid(ctx, width, height);

        // Draw notes
        drawNotes(ctx, width, height);

        // Draw playhead
        drawPlayhead(ctx, width, height);
    }, [scrollLeft, scrollTop, notes, currentTime, selectedNotes, track]);

    const drawGrid = (ctx, width, height) => {
        const startPitch = Math.floor(scrollTop / NOTE_HEIGHT);
        const endPitch = Math.min(127, startPitch + Math.ceil(height / NOTE_HEIGHT) + 1);
        const startTick = Math.floor(scrollLeft / BEAT_WIDTH * TICKS_PER_BEAT);
        const endTick = startTick + Math.ceil(width / BEAT_WIDTH * TICKS_PER_BEAT) + TICKS_PER_BEAT;

        // Draw horizontal lines (pitch rows)
        for (let pitch = startPitch; pitch <= endPitch; pitch++) {
            const y = (127 - pitch) * NOTE_HEIGHT - scrollTop;
            const noteIndex = pitch % 12;
            const isBlackKey = [1, 3, 6, 8, 10].includes(noteIndex);

            ctx.fillStyle = isBlackKey ? '#1a1a28' : '#1e1e30';
            ctx.fillRect(0, y, width, NOTE_HEIGHT);

            // Draw row line
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();
        }

        // Draw vertical lines (beats and bars)
        for (let tick = 0; tick <= endTick; tick += TICKS_PER_BEAT / 4) {
            const x = (tick / TICKS_PER_BEAT) * BEAT_WIDTH - scrollLeft;
            const isBar = tick % (TICKS_PER_BEAT * 4) === 0;
            const isBeat = tick % TICKS_PER_BEAT === 0;

            ctx.strokeStyle = isBar
                ? 'rgba(255, 255, 255, 0.15)'
                : isBeat
                    ? 'rgba(255, 255, 255, 0.08)'
                    : 'rgba(255, 255, 255, 0.03)';
            ctx.lineWidth = isBar ? 1.5 : 1;
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height);
            ctx.stroke();

            // Draw bar numbers
            if (isBar && x > 0) {
                const barNumber = tick / (TICKS_PER_BEAT * 4) + 1;
                ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
                ctx.font = '10px Inter';
                ctx.fillText(barNumber.toString(), x + 4, 12);
            }
        }
    };

    const drawNotes = (ctx, width, height) => {
        notes.forEach((note) => {
            const x = (note.startTime / TICKS_PER_BEAT) * BEAT_WIDTH - scrollLeft;
            const y = (127 - note.pitch) * NOTE_HEIGHT - scrollTop;
            const noteWidth = (note.duration / TICKS_PER_BEAT) * BEAT_WIDTH;

            // Skip if off screen
            if (x + noteWidth < 0 || x > width || y + NOTE_HEIGHT < 0 || y > height) {
                return;
            }

            const isSelected = selectedNotes.some(
                (s) => s.trackId === trackId && s.noteId === note.id
            );

            // Note body
            const velocity = note.velocity / 127;
            const color = track?.color || '#6366f1';
            ctx.fillStyle = isSelected
                ? '#22d3ee'
                : adjustColorBrightness(color, velocity);
            ctx.beginPath();
            ctx.roundRect(x + 1, y + 1, noteWidth - 2, NOTE_HEIGHT - 2, 3);
            ctx.fill();

            // Note glow for selected
            if (isSelected) {
                ctx.shadowColor = '#22d3ee';
                ctx.shadowBlur = 10;
                ctx.fill();
                ctx.shadowBlur = 0;
            }

            // Note border
            ctx.strokeStyle = isSelected
                ? '#67e8f9'
                : adjustColorBrightness(color, velocity + 0.2);
            ctx.lineWidth = 1;
            ctx.stroke();

            // Note label
            if (noteWidth > 30) {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
                ctx.font = '9px Inter';
                ctx.fillText(pitchToNoteName(note.pitch), x + 4, y + 13);
            }
        });
    };

    const drawPlayhead = (ctx, width, height) => {
        const x = (currentTime / TICKS_PER_BEAT) * BEAT_WIDTH - scrollLeft;

        if (x < 0 || x > width) return;

        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();

        // Playhead triangle
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(x - 6, 0);
        ctx.lineTo(x + 6, 0);
        ctx.lineTo(x, 10);
        ctx.closePath();
        ctx.fill();
    };

    // Helper to adjust color brightness
    const adjustColorBrightness = (hex, factor) => {
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);

        const adjustedR = Math.min(255, Math.floor(r * factor));
        const adjustedG = Math.min(255, Math.floor(g * factor));
        const adjustedB = Math.min(255, Math.floor(b * factor));

        return `rgb(${adjustedR}, ${adjustedG}, ${adjustedB})`;
    };

    // Handle mouse events
    const handleMouseDown = (e) => {
        const rect = canvasRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left + scrollLeft;
        const y = e.clientY - rect.top + scrollTop;

        const pitch = 127 - Math.floor(y / NOTE_HEIGHT);
        const tick = Math.floor(x / BEAT_WIDTH * TICKS_PER_BEAT);
        const snappedTick = Math.round(tick / gridSnap) * gridSnap;

        // Check if clicking on existing note
        const clickedNote = notes.find((note) => {
            const noteX = (note.startTime / TICKS_PER_BEAT) * BEAT_WIDTH;
            const noteWidth = (note.duration / TICKS_PER_BEAT) * BEAT_WIDTH;
            const noteY = (127 - note.pitch) * NOTE_HEIGHT;
            return (
                x >= noteX &&
                x <= noteX + noteWidth &&
                y >= noteY &&
                y <= noteY + NOTE_HEIGHT
            );
        });

        if (clickedNote) {
            // Right click to delete
            if (e.button === 2) {
                deleteNote(trackId, clickedNote.id);
                return;
            }

            // Select the note
            if (e.shiftKey) {
                // Add to selection
                const isAlreadySelected = selectedNotes.some(
                    (s) => s.trackId === trackId && s.noteId === clickedNote.id
                );
                if (!isAlreadySelected) {
                    selectNotes([
                        ...selectedNotes,
                        { trackId, noteId: clickedNote.id },
                    ]);
                }
            } else {
                selectNotes([{ trackId, noteId: clickedNote.id }]);
            }

            setDragNote(clickedNote);
            setDragStart({ x: e.clientX, y: e.clientY, note: { ...clickedNote } });
            setIsDragging(true);
        } else {
            // Create new note
            const newNote = addNote(trackId, {
                pitch,
                startTime: snappedTick,
                duration: gridSnap,
                velocity: 100,
            });

            if (newNote) {
                selectNotes([{ trackId, noteId: newNote.id }]);
                setDragNote(newNote);
                setDragStart({ x: e.clientX, y: e.clientY, note: newNote, isNew: true });
                setIsDragging(true);
            }
        }
    };

    const handleMouseMove = (e) => {
        if (!isDragging || !dragStart || !dragNote) return;

        const deltaX = e.clientX - dragStart.x;
        const deltaY = e.clientY - dragStart.y;

        const tickDelta = Math.round((deltaX / BEAT_WIDTH) * TICKS_PER_BEAT / gridSnap) * gridSnap;
        const pitchDelta = -Math.round(deltaY / NOTE_HEIGHT);

        if (dragStart.isNew) {
            // Resize new note
            const newDuration = Math.max(gridSnap, dragStart.note.duration + tickDelta);
            updateNote(trackId, dragNote.id, { duration: newDuration });
        } else {
            // Move existing note
            const newStartTime = Math.max(0, dragStart.note.startTime + tickDelta);
            const newPitch = Math.max(0, Math.min(127, dragStart.note.pitch + pitchDelta));
            updateNote(trackId, dragNote.id, { startTime: newStartTime, pitch: newPitch });
        }
    };

    const handleMouseUp = () => {
        setIsDragging(false);
        setDragStart(null);
        setDragNote(null);
    };

    // Handle scroll
    const handleScroll = (e) => {
        setScrollLeft(e.target.scrollLeft);
        setScrollTop(e.target.scrollTop);
    };

    // Redraw on changes
    useEffect(() => {
        draw();
    }, [draw]);

    // Resize canvas
    useEffect(() => {
        const handleResize = () => {
            const canvas = canvasRef.current;
            const container = containerRef.current;
            if (canvas && container) {
                canvas.width = container.clientWidth;
                canvas.height = container.clientHeight;
                draw();
            }
        };

        handleResize();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [draw]);

    return (
        <div className="piano-roll">
            {/* Piano Keys */}
            <div className="piano-keys">
                {OCTAVES.map((octave) =>
                    [...NOTES].reverse().map((note, i) => {
                        const pitch = (octave + 1) * 12 + (11 - i);
                        const isBlackKey = note.includes('#');
                        return (
                            <div
                                key={`${note}${octave}`}
                                className={`piano-key ${isBlackKey ? 'black' : 'white'}`}
                                onClick={() => playNote(trackId, pitch, 100, 0.3, track?.instrument)}
                            >
                                {note === 'C' && <span className="key-label">C{octave}</span>}
                            </div>
                        );
                    })
                )}
            </div>

            {/* Grid Container */}
            <div
                ref={containerRef}
                className="piano-roll-grid"
                onScroll={handleScroll}
            >
                <div
                    className="piano-roll-content"
                    style={{ width: totalWidth, height: totalHeight }}
                >
                    <canvas
                        ref={canvasRef}
                        className="piano-roll-canvas"
                        onMouseDown={handleMouseDown}
                        onMouseMove={handleMouseMove}
                        onMouseUp={handleMouseUp}
                        onMouseLeave={handleMouseUp}
                        onContextMenu={(e) => e.preventDefault()}
                    />
                </div>
            </div>
        </div>
    );
}
