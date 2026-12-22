import React, { useState, useRef } from 'react';
import { Music, Sparkles, ChevronUp } from 'lucide-react';
import { HorizontalScrollContainer } from './HorizontalScrollContainer';

interface NoteKey {
  note: string;
  freq: number;
  isBlack: boolean;
  label: string;
}

const NOTES: NoteKey[] = [
  { note: 'C3', freq: 130.81, isBlack: false, label: 'C' },
  { note: 'C#3', freq: 138.59, isBlack: true, label: 'C#' },
  { note: 'D3', freq: 146.83, isBlack: false, label: 'D' },
  { note: 'D#3', freq: 155.56, isBlack: true, label: 'D#' },
  { note: 'E3', freq: 164.81, isBlack: false, label: 'E' },
  { note: 'F3', freq: 174.61, isBlack: false, label: 'F' },
  { note: 'F#3', freq: 185.00, isBlack: true, label: 'F#' },
  { note: 'G3', freq: 196.00, isBlack: false, label: 'G' },
  { note: 'G#3', freq: 207.65, isBlack: true, label: 'G#' },
  { note: 'A3', freq: 220.00, isBlack: false, label: 'A' },
  { note: 'A#3', freq: 233.08, isBlack: true, label: 'A#' },
  { note: 'B3', freq: 246.94, isBlack: false, label: 'B' },
  { note: 'C4', freq: 261.63, isBlack: false, label: 'C' },
  { note: 'C#4', freq: 277.18, isBlack: true, label: 'C#' },
  { note: 'D4', freq: 293.66, isBlack: false, label: 'D' },
  { note: 'D#4', freq: 311.13, isBlack: true, label: 'D#' },
  { note: 'E4', freq: 329.63, isBlack: false, label: 'E' },
  { note: 'F4', freq: 349.23, isBlack: false, label: 'F' },
  { note: 'F#4', freq: 369.99, isBlack: true, label: 'F#' },
  { note: 'G4', freq: 392.00, isBlack: false, label: 'G' },
  { note: 'G#4', freq: 415.30, isBlack: true, label: 'G#' },
  { note: 'A4', freq: 440.00, isBlack: false, label: 'A' },
  { note: 'A#4', freq: 466.16, isBlack: true, label: 'A#' },
  { note: 'B4', freq: 493.88, isBlack: false, label: 'B' },
];

let audioCtx: AudioContext | null = null;

interface InteractivePianoProps {
  onCollapse?: () => void;
}

export const InteractivePiano: React.FC<InteractivePianoProps> = ({ onCollapse }) => {
  const [activeNotes, setActiveNotes] = useState<Set<string>>(new Set());
  const [isSustainActive, setIsSustainActive] = useState<boolean>(false);
  const sustainRef = useRef<boolean>(false);
  sustainRef.current = isSustainActive;

  const getAudioContext = () => {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  };

  const playTone = (freq: number) => {
    try {
      const ctx = getAudioContext();
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      const gain2 = ctx.createGain();

      const duration = sustainRef.current ? 2.0 : 1.2;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, ctx.currentTime);

      gain2.gain.setValueAtTime(0.08, ctx.currentTime);

      gain.gain.setValueAtTime(0.35, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      osc.connect(gain);
      osc2.connect(gain2);
      gain2.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc2.start();
      osc.stop(ctx.currentTime + duration);
      osc2.stop(ctx.currentTime + duration);
    } catch {
      // Audio context fallbacks
    }
  };

  const handleKeyPress = (key: NoteKey) => {
    playTone(key.freq);
    setActiveNotes(prev => new Set(prev).add(key.note));

    const timeout = sustainRef.current ? 650 : 380;
    setTimeout(() => {
      setActiveNotes(prev => {
        const next = new Set(prev);
        next.delete(key.note);
        return next;
      });
    }, timeout);
  };

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-2 sm:p-3 text-slate-800 space-y-1.5">
      {/* Compact Single-Line Header */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <Music className="w-3.5 h-3.5 text-sky-600 shrink-0" />
          <span className="font-bold text-slate-800 text-xs truncate">Teclado Prático</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            id="btn-toggle-sustain"
            type="button"
            onClick={() => setIsSustainActive(prev => !prev)}
            className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
              isSustainActive
                ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-sky-50'
            }`}
          >
            <Sparkles className={`w-3 h-3 shrink-0 ${isSustainActive ? 'text-white' : 'text-sky-600'}`} />
            <span>Sustain{isSustainActive ? ' ON' : ''}</span>
          </button>

          {onCollapse && (
            <button
              id="btn-collapse-piano"
              type="button"
              onClick={onCollapse}
              className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ChevronUp className="w-3.5 h-3.5 shrink-0" />
              <span>Ocultar</span>
            </button>
          )}
        </div>
      </div>

      {/* Piano Keys Visualizer */}
      <HorizontalScrollContainer
        ariaLabel="Teclado virtual deslizável"
        scrollClassName="relative select-none"
        variant="compact"
      >
        <div className="flex min-w-[540px] h-28 sm:h-36 bg-white p-1.5 rounded-lg border border-slate-200 relative justify-center">
          {NOTES.filter(n => !n.isBlack).map((whiteKey) => {
            const isActive = activeNotes.has(whiteKey.note);
            const octave = whiteKey.note.slice(-1);
            const rootLetter = whiteKey.note.slice(0, -1);
            const blackKeyNote = `${rootLetter}#${octave}`;
            const blackKey = NOTES.find(n => n.note === blackKeyNote);

            return (
              <div key={whiteKey.note} className="relative flex-1 max-w-[42px] h-full flex flex-col justify-end">
                {/* White Key */}
                <button
                  id={`piano-key-${whiteKey.note}`}
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handleKeyPress(whiteKey);
                  }}
                  onClick={(e) => {
                    if (e.detail === 0) handleKeyPress(whiteKey);
                  }}
                  className={`w-full h-full rounded-b-md border transition-colors duration-75 flex flex-col justify-end items-center pb-1.5 text-[10px] font-bold touch-manipulation cursor-pointer ${
                    isActive
                      ? 'bg-sky-500 text-white border-sky-500 shadow-inner'
                      : 'bg-gradient-to-b from-slate-50 to-white text-slate-700 border-slate-200 hover:bg-sky-50/70'
                  }`}
                >
                  <span className="select-none pointer-events-none">{whiteKey.label}</span>
                </button>

                {/* Black Key Overlay */}
                {blackKey && ['C', 'D', 'F', 'G', 'A'].includes(rootLetter) && (
                  <button
                    id={`piano-key-${blackKey.note}`}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleKeyPress(blackKey);
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (e.detail === 0) handleKeyPress(blackKey);
                    }}
                    style={{ left: '64%', width: '72%', height: '58%' }}
                    className={`absolute top-0 z-10 rounded-b-sm border border-slate-950 transition-colors duration-75 flex items-end justify-center pb-1 text-[9px] font-bold touch-manipulation cursor-pointer ${
                      activeNotes.has(blackKey.note)
                        ? 'bg-sky-600 text-white border-sky-500'
                        : 'bg-slate-900 hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="select-none pointer-events-none">{blackKey.label}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </HorizontalScrollContainer>
    </div>
  );
};
